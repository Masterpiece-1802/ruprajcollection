import {
  jsonResponse,
  errorResponse,
  hmacSha256Hex,
  timingSafeEqual,
  finalizePaidOrder,
} from '../../server/utils.js';

/**
 * POST /api/razorpay-webhook
 * Backup confirmation channel in case a shopper closes the tab after paying UPI/card.
 */
export async function onRequestPost({ request, env }) {
  try {
    if (!env?.DB) return errorResponse('Database not configured.', 503, 'DB_MISSING');
    const webhookSecret = env.RAZORPAY_WEBHOOK_SECRET;
    if (!webhookSecret) return errorResponse('Webhook secret not configured.', 503, 'WEBHOOK_NOT_CONFIGURED');

    const signature = request.headers.get('X-Razorpay-Signature') || '';
    if (!signature) return errorResponse('Missing signature header.', 400, 'MISSING_SIGNATURE');

    const rawBody = await request.text();
    const expected = await hmacSha256Hex(webhookSecret, rawBody);
    if (!timingSafeEqual(expected, signature)) {
      return errorResponse('Invalid webhook signature.', 401, 'INVALID_SIGNATURE');
    }

    const event = JSON.parse(rawBody);
    const eventType = event?.event || '';

    if (eventType === 'payment.captured' || eventType === 'order.paid') {
      const paymentEntity = event?.payload?.payment?.entity;
      const rzpOrderId = paymentEntity?.order_id || event?.payload?.order?.entity?.id;
      const rzpPaymentId = paymentEntity?.id;
      if (rzpOrderId && rzpPaymentId) {
        const row = await env.DB.prepare('SELECT order_id FROM orders WHERE razorpay_order_id = ?')
          .bind(rzpOrderId)
          .first();
        if (row?.order_id) {
          await finalizePaidOrder(env, row.order_id, rzpPaymentId);
        }
      }
    } else if (eventType === 'payment.failed') {
      const rzpOrderId = event?.payload?.payment?.entity?.order_id;
      if (rzpOrderId) {
        await env.DB.prepare(
          "UPDATE orders SET status = CASE WHEN status = 'pending' THEN 'failed' ELSE status END, updated_at = ? WHERE razorpay_order_id = ?"
        )
          .bind(new Date().toISOString(), rzpOrderId)
          .run();
      }
    }

    return jsonResponse({ ok: true, received: eventType });
  } catch (err) {
    console.error('Webhook error:', err);
    return errorResponse('Webhook processing failed.', 500, 'WEBHOOK_ERROR');
  }
}
