// Shared backend helpers for Cloudflare Pages Functions (Web Crypto API, zero Node deps).

export const DEFAULT_FREE_SHIPPING_THRESHOLD_PAISE = 99900; // ₹999
export const DEFAULT_SHIPPING_CHARGE_PAISE = 9900; // ₹99
export const MAX_QTY_PER_ITEM = 20;
export const MAX_ITEMS_PER_ORDER = 40;

export function getShippingConfig(env) {
  const threshold = Number.parseInt(env?.FREE_SHIPPING_THRESHOLD_PAISE || '', 10);
  const charge = Number.parseInt(env?.SHIPPING_CHARGE_PAISE || '', 10);
  return {
    freeShippingThresholdPaise: Number.isFinite(threshold) && threshold >= 0 ? threshold : DEFAULT_FREE_SHIPPING_THRESHOLD_PAISE,
    shippingChargePaise: Number.isFinite(charge) && charge >= 0 ? charge : DEFAULT_SHIPPING_CHARGE_PAISE,
  };
}

export function calculateShippingPaise(subtotalPaise, env) {
  const { freeShippingThresholdPaise, shippingChargePaise } = getShippingConfig(env);
  if (subtotalPaise <= 0) return 0;
  return subtotalPaise >= freeShippingThresholdPaise ? 0 : shippingChargePaise;
}

export function jsonResponse(data, status = 200, extraHeaders = {}) {
  return new Response(JSON.stringify(data), {
    status,
    headers: {
      'Content-Type': 'application/json; charset=utf-8',
      'Cache-Control': 'no-store',
      'X-Content-Type-Options': 'nosniff',
      ...extraHeaders,
    },
  });
}

export function errorResponse(message, status = 400, code = 'BAD_REQUEST', extra = {}) {
  return jsonResponse({ ok: false, error: message, code, ...extra }, status);
}

export function safeString(value, maxLen = 200) {
  if (typeof value !== 'string') return '';
  return value.replace(/[\u0000-\u0008\u000B\u000C\u000E-\u001F\u007F]/g, '').trim().slice(0, maxLen);
}

export function normalizePhone(phone) {
  const digits = String(phone || '').replace(/\D/g, '');
  if (digits.length === 12 && digits.startsWith('91')) return digits.slice(2);
  if (digits.length === 11 && digits.startsWith('0')) return digits.slice(1);
  return digits;
}

export function isValidEmail(email) {
  return /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(email);
}

export function isValidIndianPincode(pin) {
  return /^[1-9][0-9]{5}$/.test(pin);
}

export function timingSafeEqual(a, b) {
  if (typeof a !== 'string' || typeof b !== 'string') return false;
  const enc = new TextEncoder();
  const ba = enc.encode(a);
  const bb = enc.encode(b);
  if (ba.length !== bb.length) return false;
  let diff = 0;
  for (let i = 0; i < ba.length; i++) diff |= ba[i] ^ bb[i];
  return diff === 0;
}

export async function hmacSha256Hex(secret, message) {
  const enc = new TextEncoder();
  const key = await crypto.subtle.importKey(
    'raw',
    enc.encode(secret),
    { name: 'HMAC', hash: 'SHA-256' },
    false,
    ['sign']
  );
  const sig = await crypto.subtle.sign('HMAC', key, enc.encode(message));
  return [...new Uint8Array(sig)].map((b) => b.toString(16).padStart(2, '0')).join('');
}

export async function verifyAdmin(request, env) {
  const configured = typeof env?.ADMIN_TOKEN === 'string' ? env.ADMIN_TOKEN.trim() : '';
  if (!configured) {
    return { ok: false, status: 503, error: 'ADMIN_TOKEN is not configured on the server. Please add it in Cloudflare Pages secrets and redeploy.' };
  }
  if (configured.length < 8) {
    return { ok: false, status: 503, error: `ADMIN_TOKEN is too short (${configured.length} chars). Please update it to at least 8 characters and redeploy.` };
  }
  const auth = request.headers.get('Authorization') || '';
  const match = auth.match(/^Bearer\s+(.+)$/i);
  if (!match || !timingSafeEqual(match[1].trim(), configured)) {
    return { ok: false, status: 401, error: 'Unauthorized. Invalid admin password.' };
  }
  return { ok: true };
}

export function getInvoiceSigningSecret(env) {
  return env?.INVOICE_SIGNING_SECRET || env?.RAZORPAY_KEY_SECRET || env?.ADMIN_TOKEN || '';
}

export async function createInvoiceToken(orderId, env) {
  const secret = getInvoiceSigningSecret(env);
  if (!secret) return '';
  return (await hmacSha256Hex(secret, `invoice:${orderId}`)).slice(0, 32);
}

export async function verifyInvoiceToken(orderId, token, env) {
  if (!orderId || !token) return false;
  const expected = await createInvoiceToken(orderId, env);
  if (!expected) return false;
  return timingSafeEqual(expected, token);
}

export function generateOrderId() {
  const now = new Date();
  const y = String(now.getUTCFullYear()).slice(-2);
  const m = String(now.getUTCMonth() + 1).padStart(2, '0');
  const d = String(now.getUTCDate()).padStart(2, '0');
  const bytes = new Uint8Array(4);
  crypto.getRandomValues(bytes);
  const rand = [...bytes].map((b) => b.toString(16).padStart(2, '0')).join('').toUpperCase();
  return `RC-${y}${m}${d}-${rand}`;
}

export function getFiscalYearCode(date = new Date()) {
  // Indian financial year: April 1 to March 31
  const y = date.getUTCFullYear();
  const m = date.getUTCMonth() + 1;
  const startYear = m >= 4 ? y : y - 1;
  const endShort = String(startYear + 1).slice(-2);
  return { key: `invoice_seq_${startYear}_${endShort}`, label: `${startYear}-${endShort}` };
}

export function formatINR(paise) {
  const rupees = paise / 100;
  return new Intl.NumberFormat('en-IN', {
    style: 'currency',
    currency: 'INR',
    maximumFractionDigits: rupees % 1 === 0 ? 0 : 2,
  }).format(rupees);
}

export async function createRazorpayOrder({ keyId, keySecret, amountPaise, receipt, notes }) {
  const credentials = btoa(`${keyId}:${keySecret}`);
  const resp = await fetch('https://api.razorpay.com/v1/orders', {
    method: 'POST',
    headers: {
      Authorization: `Basic ${credentials}`,
      'Content-Type': 'application/json',
    },
    body: JSON.stringify({
      amount: amountPaise,
      currency: 'INR',
      receipt,
      notes,
    }),
  });
  const payload = await resp.json().catch(() => ({}));
  if (!resp.ok || !payload.id) {
    const desc = payload?.error?.description || `Razorpay API error (${resp.status})`;
    const err = new Error(desc);
    err.status = resp.status === 401 ? 401 : 500;
    err.code = resp.status === 401 ? 'RAZORPAY_AUTH_FAILED' : 'RAZORPAY_API_ERROR';
    throw err;
  }
  return payload;
}

/**
 * Atomically marks a pending order as paid, assigns a sequential invoice number,
 * and decrements product stock inside Cloudflare D1. Safe for concurrent client+webhook calls.
 */
export async function finalizePaidOrder(env, orderId, razorpayPaymentId) {
  const db = env.DB;
  const existing = await db.prepare('SELECT * FROM orders WHERE order_id = ?').bind(orderId).first();
  if (!existing) {
    return { ok: false, status: 404, error: 'Order not found.' };
  }
  if (existing.status === 'paid') {
    const token = await createInvoiceToken(orderId, env);
    return { ok: true, alreadyPaid: true, order: existing, invoiceToken: token };
  }

  const nowIso = new Date().toISOString();
  const fy = getFiscalYearCode();

  // Atomically advance counter for fiscal year invoice sequence
  await db.prepare('INSERT OR IGNORE INTO counters (key, value) VALUES (?, 0)').bind(fy.key).run();
  const counterRes = await db
    .prepare('UPDATE counters SET value = value + 1 WHERE key = ? RETURNING value')
    .bind(fy.key)
    .first();
  const seq = Number(counterRes?.value || 1);
  const invoiceNo = `RC/${fy.label}/${String(seq).padStart(4, '0')}`;

  // Transition order from pending -> paid conditionally to prevent double stock decrement!
  const updateOrderRes = await db
    .prepare(
      `UPDATE orders
       SET status = 'paid',
           fulfillment_status = 'confirmed',
           razorpay_payment_id = ?,
           invoice_no = ?,
           paid_at = ?,
           updated_at = ?
       WHERE order_id = ? AND status != 'paid'`
    )
    .bind(razorpayPaymentId, invoiceNo, nowIso, nowIso, orderId)
    .run();

  if (!updateOrderRes.meta || updateOrderRes.meta.changes === 0) {
    // Another request (e.g. webhook) just marked it paid concurrently — return current state idempotently
    const refreshed = await db.prepare('SELECT * FROM orders WHERE order_id = ?').bind(orderId).first();
    const token = await createInvoiceToken(orderId, env);
    return { ok: true, alreadyPaid: true, order: refreshed, invoiceToken: token };
  }

  // Decrement stock safely for every ordered item
  let items = [];
  try {
    items = JSON.parse(existing.items_json || '[]');
  } catch {
    items = [];
  }

  let needsStockReview = 0;
  for (const item of items) {
    const qty = Number(item.quantity) || 0;
    if (qty <= 0 || !item.product_id) continue;
    const decRes = await db
      .prepare(
        `UPDATE products
         SET stock = stock - ?, updated_at = ?
         WHERE id = ? AND stock >= ?`
      )
      .bind(qty, nowIso, item.product_id, qty)
      .run();
    if (!decRes.meta || decRes.meta.changes === 0) {
      needsStockReview = 1;
      await db
        .prepare(
          `UPDATE products
           SET stock = 0, updated_at = ?
           WHERE id = ?`
        )
        .bind(nowIso, item.product_id)
        .run();
    }
  }

  if (needsStockReview) {
    await db
      .prepare('UPDATE orders SET needs_stock_review = 1, updated_at = ? WHERE order_id = ?')
      .bind(nowIso, orderId)
      .run();
  }

  const paidOrder = await db.prepare('SELECT * FROM orders WHERE order_id = ?').bind(orderId).first();
  const invoiceToken = await createInvoiceToken(orderId, env);

  // Best-effort email invoice via Resend (only if configured; never blocks checkout)
  try {
    await sendInvoiceEmailIfConfigured(env, paidOrder, items, invoiceToken);
  } catch (err) {
    console.error('Invoice email failed:', err);
  }

  return { ok: true, alreadyPaid: false, order: paidOrder, invoiceToken };
}

function escapeHtml(str) {
  return String(str ?? '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

export async function sendInvoiceEmailIfConfigured(env, order, items, invoiceToken) {
  if (!env?.RESEND_API_KEY || !order?.customer_email) return;
  const siteUrl = (env.SITE_URL || 'https://ruprajcollection.pages.dev').replace(/\/$/, '');
  const invoiceUrl = `${siteUrl}/invoice/?order=${encodeURIComponent(order.order_id)}&token=${encodeURIComponent(invoiceToken)}`;
  const from = env.RESEND_FROM || 'Rupraj Collection <orders@ruprajcollection.pages.dev>';
  const rowsHtml = items
    .map(
      (it) =>
        `<tr><td style="padding:8px;border-bottom:1px solid #eee;">${escapeHtml(it.name_en)}</td><td style="padding:8px;border-bottom:1px solid #eee;text-align:center;">${Number(it.quantity)}</td><td style="padding:8px;border-bottom:1px solid #eee;text-align:right;">${formatINR(it.line_total_paise)}</td></tr>`
    )
    .join('');

  const html = `
    <div style="font-family:Georgia,serif;max-width:600px;margin:0 auto;background:#fbf7f1;padding:24px;border:1px solid #e7dac8;color:#231a17;">
      <h1 style="color:#6e1423;margin:0 0 6px;">Rupraj Collection</h1>
      <p style="margin:0 0 18px;color:#65564f;font-size:14px;">Handmade Woolen Rangoli • Nashik, Maharashtra</p>
      <p>Namaste ${escapeHtml(order.customer_name)},</p>
      <p>Thank you for your order! Your payment has been confirmed and your invoice <strong>${escapeHtml(order.invoice_no)}</strong> is ready.</p>
      <table style="width:100%;border-collapse:collapse;background:#fff;margin:16px 0;font-family:sans-serif;font-size:14px;">
        <thead><tr style="background:#6e1423;color:#fff;"><th style="padding:8px;text-align:left;">Item</th><th style="padding:8px;">Qty</th><th style="padding:8px;text-align:right;">Amount</th></tr></thead>
        <tbody>${rowsHtml}</tbody>
        <tfoot>
          <tr><td colspan="2" style="padding:8px;text-align:right;">Subtotal</td><td style="padding:8px;text-align:right;">${formatINR(order.subtotal_paise)}</td></tr>
          <tr><td colspan="2" style="padding:8px;text-align:right;">Delivery</td><td style="padding:8px;text-align:right;">${order.shipping_paise === 0 ? 'FREE' : formatINR(order.shipping_paise)}</td></tr>
          <tr style="font-weight:bold;color:#6e1423;"><td colspan="2" style="padding:10px;text-align:right;border-top:2px solid #6e1423;">Total Paid</td><td style="padding:10px;text-align:right;border-top:2px solid #6e1423;">${formatINR(order.total_paise)}</td></tr>
        </tfoot>
      </table>
      <p><a href="${invoiceUrl}" style="display:inline-block;background:#6e1423;color:#fff;padding:12px 22px;text-decoration:none;border-radius:6px;font-family:sans-serif;">View & Print Invoice</a></p>
      <p style="font-size:13px;color:#65564f;font-family:sans-serif;"><strong>Estimated Delivery:</strong> 15–20 days (freshly packed handmade pieces).<br><strong>Important:</strong> Please record an uncut 360° unboxing video while opening your sealed parcel — required for any damage claim.</p>
      <p style="font-size:12px;color:#65564f;font-family:sans-serif;">Order ID: ${escapeHtml(order.order_id)} | Need help? Call/WhatsApp +91 9403164798</p>
    </div>
  `;

  await fetch('https://api.resend.com/emails', {
    method: 'POST',
    headers: {
      Authorization: `Bearer ${env.RESEND_API_KEY}`,
      'Content-Type': 'application/json',
    },
    body: JSON.stringify({
      from,
      to: [order.customer_email],
      subject: `Order Confirmed — Invoice ${order.invoice_no} | Rupraj Collection`,
      html,
    }),
  });
}

export function sanitizePublicOrder(order) {
  let items = [];
  try {
    items = JSON.parse(order.items_json || '[]');
  } catch {
    items = [];
  }
  return {
    order_id: order.order_id,
    invoice_no: order.invoice_no,
    razorpay_order_id: order.razorpay_order_id,
    razorpay_payment_id: order.razorpay_payment_id,
    status: order.status,
    fulfillment_status: order.fulfillment_status,
    customer_name: order.customer_name,
    customer_email: order.customer_email,
    customer_phone: order.customer_phone,
    address_line1: order.address_line1,
    address_line2: order.address_line2,
    city: order.city,
    state: order.state,
    pincode: order.pincode,
    notes: order.notes,
    items,
    subtotal_paise: order.subtotal_paise,
    shipping_paise: order.shipping_paise,
    total_paise: order.total_paise,
    currency: order.currency,
    tracking_note: order.tracking_note,
    paid_at: order.paid_at,
    created_at: order.created_at,
  };
}
