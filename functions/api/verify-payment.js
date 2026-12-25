import {
  jsonResponse,
  errorResponse,
  safeString,
  hmacSha256Hex,
  timingSafeEqual,
  finalizePaidOrder,
  sanitizePublicOrder,
} from '../../server/utils.js';

export async function onRequestPost({ request, env }) {
  try {
    if (!env?.DB) return errorResponse('Database is not configured.', 503, 'DB_MISSING');
    if (!env?.RAZORPAY_KEY_SECRET) {
      return errorResponse('Payment secret is not configured.', 503, 'RAZORPAY_NOT_CONFIGURED');
    }

    let body;
    try {
      body = await request.json();
    } catch {
      return errorResponse('Invalid JSON payload.', 400, 'INVALID_JSON');
    }

    const orderId = safeString(body?.order_id, 60);
    const razorpayOrderId = safeString(body?.razorpay_order_id, 80);
    const razorpayPaymentId = safeString(body?.razorpay_payment_id, 80);
    const razorpaySignature = safeString(body?.razorpay_signature, 200);

    if (!orderId || !razorpayOrderId || !razorpayPaymentId || !razorpaySignature) {
      return errorResponse('Missing payment verification fields.', 400, 'MISSING_FIELDS');
    }

    const order = await env.DB.prepare('SELECT order_id, razorpay_order_id, status FROM orders WHERE order_id = ?')
      .bind(orderId)
      .first();

    if (!order) return errorResponse('Order not found.', 404, 'ORDER_NOT_FOUND');
    if (order.razorpay_order_id !== razorpayOrderId) {
      return errorResponse('Razorpay order mismatch.', 400, 'ORDER_MISMATCH');
    }

    const expectedSig = await hmacSha256Hex(
      env.RAZORPAY_KEY_SECRET,
      `${razorpayOrderId}|${razorpayPaymentId}`
    );

    if (!timingSafeEqual(expectedSig, razorpaySignature)) {
      await env.DB.prepare(
        "UPDATE orders SET status = CASE WHEN status = 'pending' THEN 'failed' ELSE status END, updated_at = ? WHERE order_id = ?"
      )
        .bind(new Date().toISOString(), orderId)
        .run();
      return errorResponse('Payment signature verification failed.', 400, 'INVALID_SIGNATURE');
    }

    const finalized = await finalizePaidOrder(env, orderId, razorpayPaymentId);
    if (!finalized.ok) {
      return errorResponse(finalized.error || 'Could not finalize order.', finalized.status || 500, 'FINALIZE_FAILED');
    }

    const invoiceUrl = `/invoice/?order=${encodeURIComponent(finalized.order.order_id)}&token=${encodeURIComponent(finalized.invoiceToken)}`;

    return jsonResponse({
      ok: true,
      already_paid: finalized.alreadyPaid,
      order_id: finalized.order.order_id,
      invoice_no: finalized.order.invoice_no,
      invoice_token: finalized.invoiceToken,
      invoice_url: invoiceUrl,
      order: sanitizePublicOrder(finalized.order),
    });
  } catch (err) {
    console.error('POST /api/verify-payment error:', err);
    return errorResponse('Could not verify payment right now. If money was deducted, contact us with your Order ID.', 500, 'VERIFY_ERROR');
  }
}
