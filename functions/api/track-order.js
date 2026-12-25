import {
  jsonResponse,
  errorResponse,
  safeString,
  normalizePhone,
  createInvoiceToken,
  sanitizePublicOrder,
} from '../../server/utils.js';

export async function onRequestPost({ request, env }) {
  try {
    if (!env?.DB) return errorResponse('Database not configured.', 503, 'DB_MISSING');
    let body;
    try {
      body = await request.json();
    } catch {
      return errorResponse('Invalid JSON body.', 400, 'INVALID_JSON');
    }

    const orderId = safeString(body?.order_id || '', 60).toUpperCase();
    const contactRaw = safeString(body?.contact || '', 140);
    if (!orderId || !contactRaw) {
      return errorResponse('Please enter both your Order ID and registered mobile number or email.', 400, 'MISSING_FIELDS');
    }

    const order = await env.DB.prepare('SELECT * FROM orders WHERE UPPER(order_id) = ?').bind(orderId).first();
    if (!order) {
      return errorResponse('No order found matching that Order ID and contact detail.', 404, 'NOT_FOUND');
    }

    const contactPhone = normalizePhone(contactRaw);
    const contactEmail = contactRaw.toLowerCase();
    const matchesPhone = contactPhone.length === 10 && order.customer_phone === contactPhone;
    const matchesEmail = order.customer_email.toLowerCase() === contactEmail;

    if (!matchesPhone && !matchesEmail) {
      return errorResponse('No order found matching that Order ID and contact detail.', 404, 'NOT_FOUND');
    }

    const invoiceToken = await createInvoiceToken(order.order_id, env);
    const invoiceUrl =
      order.status === 'paid'
        ? `/invoice/?order=${encodeURIComponent(order.order_id)}&token=${encodeURIComponent(invoiceToken)}`
        : null;

    return jsonResponse({
      ok: true,
      order: sanitizePublicOrder(order),
      invoice_url: invoiceUrl,
    });
  } catch (err) {
    console.error('POST /api/track-order error:', err);
    return errorResponse('Unable to check order status right now.', 500, 'TRACK_ERROR');
  }
}
