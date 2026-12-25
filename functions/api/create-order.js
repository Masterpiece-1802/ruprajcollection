import {
  jsonResponse,
  errorResponse,
  safeString,
  normalizePhone,
  isValidEmail,
  isValidIndianPincode,
  calculateShippingPaise,
  generateOrderId,
  createRazorpayOrder,
  MAX_QTY_PER_ITEM,
  MAX_ITEMS_PER_ORDER,
} from '../../server/utils.js';

/**
 * POST /api/create-order
 * Security rule: ALWAYS fetch prices & stock from D1 and recalculate subtotal,
 * shipping, and grand total strictly on the server. Any price/total sent by the
 * client is completely ignored.
 */
export async function onRequestPost({ request, env }) {
  try {
    if (!env?.DB) {
      return errorResponse('Database is not configured. Please bind D1 as DB.', 503, 'DB_MISSING');
    }

    const keyId = env.RAZORPAY_KEY_ID;
    const keySecret = env.RAZORPAY_KEY_SECRET;
    if (!keyId || !keySecret) {
      return errorResponse(
        'Payment gateway is not configured yet. Please add RAZORPAY_KEY_ID and RAZORPAY_KEY_SECRET secrets.',
        503,
        'RAZORPAY_NOT_CONFIGURED'
      );
    }

    let body;
    try {
      body = await request.json();
    } catch {
      return errorResponse('Invalid JSON request body.', 400, 'INVALID_JSON');
    }

    // 1. Validate customer details
    const customer = body?.customer || {};
    const customerName = safeString(customer.name, 100);
    const customerEmail = safeString(customer.email, 140).toLowerCase();
    const customerPhone = normalizePhone(customer.phone);
    const addressLine1 = safeString(customer.addressLine1, 200);
    const addressLine2 = safeString(customer.addressLine2, 200);
    const city = safeString(customer.city, 80);
    const state = safeString(customer.state, 80);
    const pincode = safeString(customer.pincode, 10).replace(/\D/g, '');
    const notes = safeString(customer.notes, 400);
    const language = ['en', 'hi', 'mr'].includes(body?.language) ? body.language : 'en';
    const acceptedPolicy = body?.acceptedPolicy === true;

    if (customerName.length < 2) return errorResponse('Please enter your full name.', 400, 'INVALID_NAME');
    if (!isValidEmail(customerEmail)) return errorResponse('Please enter a valid email address.', 400, 'INVALID_EMAIL');
    if (!/^[6-9]\d{9}$/.test(customerPhone)) {
      return errorResponse('Please enter a valid 10-digit Indian mobile number.', 400, 'INVALID_PHONE');
    }
    if (addressLine1.length < 5) return errorResponse('Please enter your complete delivery address.', 400, 'INVALID_ADDRESS');
    if (city.length < 2) return errorResponse('Please enter your city.', 400, 'INVALID_CITY');
    if (state.length < 2) return errorResponse('Please select your state.', 400, 'INVALID_STATE');
    if (!isValidIndianPincode(pincode)) return errorResponse('Please enter a valid 6-digit Indian PIN code.', 400, 'INVALID_PINCODE');
    if (!acceptedPolicy) {
      return errorResponse(
        'Please acknowledge the 15–20 day delivery timeline and unboxing video damage-claim policy.',
        400,
        'POLICY_NOT_ACCEPTED'
      );
    }

    // 2. Validate & deduplicate cart items (ONLY id & quantity are trusted!)
    const rawItems = Array.isArray(body?.items) ? body.items : [];
    if (rawItems.length === 0) return errorResponse('Your cart is empty.', 400, 'EMPTY_CART');
    if (rawItems.length > MAX_ITEMS_PER_ORDER) return errorResponse('Too many distinct items in one order.', 400, 'TOO_MANY_ITEMS');

    const qtyById = new Map();
    for (const raw of rawItems) {
      const id = safeString(String(raw?.id || ''), 80);
      const qty = Number(raw?.quantity);
      if (!id || !Number.isInteger(qty) || qty < 1 || qty > MAX_QTY_PER_ITEM) {
        return errorResponse('Invalid item or quantity in cart.', 400, 'INVALID_ITEM');
      }
      const nextQty = (qtyById.get(id) || 0) + qty;
      if (nextQty > MAX_QTY_PER_ITEM) {
        return errorResponse(`Maximum ${MAX_QTY_PER_ITEM} units allowed per design in a single order.`, 400, 'QTY_LIMIT');
      }
      qtyById.set(id, nextQty);
    }

    // 3. Look up authoritative prices & stock in D1
    const ids = [...qtyById.keys()];
    const placeholders = ids.map(() => '?').join(',');
    const { results: dbProducts } = await env.DB.prepare(
      `SELECT id, sku, slug, name_en, name_hi, name_mr, unit, size_label, price_paise, stock, is_active, image_path
       FROM products
       WHERE id IN (${placeholders})`
    )
      .bind(...ids)
      .all();

    const productMap = new Map((dbProducts || []).map((p) => [p.id, p]));
    const serverItems = [];
    let subtotalPaise = 0;
    const stockIssues = [];

    for (const [id, qty] of qtyById.entries()) {
      const prod = productMap.get(id);
      if (!prod || prod.is_active !== 1) {
        return errorResponse(`One of the selected items is no longer available (${id}).`, 400, 'PRODUCT_UNAVAILABLE');
      }
      if (prod.stock < qty) {
        stockIssues.push({
          id: prod.id,
          name: prod.name_en,
          available: prod.stock,
          requested: qty,
        });
      }
      // Strictly use DB price_paise — NEVER client price!
      const unitPricePaise = Number(prod.price_paise);
      if (!Number.isInteger(unitPricePaise) || unitPricePaise <= 0) {
        return errorResponse(`Invalid server pricing for ${prod.name_en}.`, 500, 'BAD_PRICE');
      }
      const lineTotalPaise = unitPricePaise * qty;
      subtotalPaise += lineTotalPaise;
      serverItems.push({
        product_id: prod.id,
        sku: prod.sku,
        slug: prod.slug,
        name_en: prod.name_en,
        name_hi: prod.name_hi,
        name_mr: prod.name_mr,
        unit: prod.unit,
        size_label: prod.size_label,
        image_path: prod.image_path,
        unit_price_paise: unitPricePaise,
        quantity: qty,
        line_total_paise: lineTotalPaise,
      });
    }

    if (stockIssues.length > 0) {
      const first = stockIssues[0];
      const msg =
        first.available === 0
          ? `"${first.name}" is currently out of stock. Please remove it from your cart.`
          : `Only ${first.available} left in stock for "${first.name}". Please reduce quantity.`;
      return errorResponse(msg, 409, 'OUT_OF_STOCK', { stock_issues: stockIssues });
    }

    // 4. Recalculate shipping & grand total strictly on the server
    const shippingPaise = calculateShippingPaise(subtotalPaise, env);
    const totalPaise = subtotalPaise + shippingPaise;
    if (totalPaise < 100) {
      return errorResponse('Order total must be at least ₹1.', 400, 'MIN_AMOUNT');
    }

    // 5. Create Razorpay Order via REST API
    const orderId = generateOrderId();
    const razorpayOrder = await createRazorpayOrder({
      keyId,
      keySecret,
      amountPaise: totalPaise,
      receipt: orderId,
      notes: {
        order_id: orderId,
        customer_name: customerName,
        customer_phone: customerPhone,
        item_count: String(serverItems.reduce((sum, i) => sum + i.quantity, 0)),
      },
    });

    // 6. Save pending order & normalized order_items inside D1
    const itemsJson = JSON.stringify(serverItems);
    const stmts = [
      env.DB.prepare(
        `INSERT INTO orders (
          order_id, razorpay_order_id, status, fulfillment_status,
          customer_name, customer_email, customer_phone,
          address_line1, address_line2, city, state, pincode, notes, language,
          items_json, subtotal_paise, shipping_paise, total_paise, currency
        ) VALUES (?, ?, 'pending', 'new', ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, 'INR')`
      ).bind(
        orderId,
        razorpayOrder.id,
        customerName,
        customerEmail,
        customerPhone,
        addressLine1,
        addressLine2,
        city,
        state,
        pincode,
        notes,
        language,
        itemsJson,
        subtotalPaise,
        shippingPaise,
        totalPaise
      ),
      ...serverItems.map((it) =>
        env.DB.prepare(
          `INSERT INTO order_items (order_id, product_id, sku, name_en, unit_price_paise, quantity, line_total_paise)
           VALUES (?, ?, ?, ?, ?, ?, ?)`
        ).bind(orderId, it.product_id, it.sku, it.name_en, it.unit_price_paise, it.quantity, it.line_total_paise)
      ),
    ];

    await env.DB.batch(stmts);

    return jsonResponse({
      ok: true,
      order_id: orderId,
      razorpay_order_id: razorpayOrder.id,
      razorpay_key_id: keyId, // Public key ID only — NEVER secret!
      amount_paise: totalPaise,
      currency: 'INR',
      subtotal_paise: subtotalPaise,
      shipping_paise: shippingPaise,
      total_paise: totalPaise,
      items: serverItems,
      prefill: {
        name: customerName,
        email: customerEmail,
        contact: customerPhone,
      },
    });
  } catch (err) {
    console.error('POST /api/create-order error:', err);
    const status = err?.status === 401 ? 401 : 500;
    const code = err?.code || 'ORDER_CREATE_FAILED';
    return errorResponse(err?.message || 'Could not create payment order. Please try again.', status, code);
  }
}
