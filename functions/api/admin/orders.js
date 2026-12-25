import {
  jsonResponse,
  errorResponse,
  verifyAdmin,
  safeString,
  createInvoiceToken,
  sanitizePublicOrder,
} from '../../../server/utils.js';

const ALLOWED_FULFILLMENT = new Set([
  'new',
  'confirmed',
  'crafting',
  'packed',
  'shipped',
  'delivered',
  'cancelled',
]);

export async function onRequestGet({ request, env }) {
  try {
    const auth = await verifyAdmin(request, env);
    if (!auth.ok) return errorResponse(auth.error, auth.status, 'UNAUTHORIZED');
    if (!env?.DB) return errorResponse('Database not configured.', 503, 'DB_MISSING');

    const url = new URL(request.url);
    const statusFilter = safeString(url.searchParams.get('status') || '', 30);

    let query = 'SELECT * FROM orders';
    const params = [];
    if (statusFilter && statusFilter !== 'all') {
      query += ' WHERE status = ?';
      params.push(statusFilter);
    }
    query += ' ORDER BY created_at DESC LIMIT 250';

    const { results } = await env.DB.prepare(query).bind(...params).all();
    const orders = await Promise.all(
      (results || []).map(async (row) => {
        const token = await createInvoiceToken(row.order_id, env);
        return {
          ...sanitizePublicOrder(row),
          needs_stock_review: row.needs_stock_review === 1,
          invoice_url:
            row.status === 'paid'
              ? `/invoice/?order=${encodeURIComponent(row.order_id)}&token=${encodeURIComponent(token)}`
              : null,
        };
      })
    );

    return jsonResponse({ ok: true, orders });
  } catch (err) {
    console.error('GET /api/admin/orders error:', err);
    return errorResponse('Failed to load orders.', 500, 'ADMIN_ORDERS_GET_ERROR');
  }
}

export async function onRequestPatch({ request, env }) {
  try {
    const auth = await verifyAdmin(request, env);
    if (!auth.ok) return errorResponse(auth.error, auth.status, 'UNAUTHORIZED');
    if (!env?.DB) return errorResponse('Database not configured.', 503, 'DB_MISSING');

    let body;
    try {
      body = await request.json();
    } catch {
      return errorResponse('Invalid JSON payload.', 400, 'INVALID_JSON');
    }

    const orderId = safeString(body?.order_id || '', 60);
    if (!orderId) return errorResponse('order_id is required.', 400, 'MISSING_ORDER_ID');

    const fields = [];
    const values = [];

    if (body.fulfillment_status !== undefined) {
      const fs = safeString(body.fulfillment_status, 30);
      if (!ALLOWED_FULFILLMENT.has(fs)) {
        return errorResponse('Invalid fulfillment status.', 400, 'INVALID_STATUS');
      }
      fields.push('fulfillment_status = ?');
      values.push(fs);
    }

    if (body.tracking_note !== undefined) {
      fields.push('tracking_note = ?');
      values.push(safeString(body.tracking_note, 300));
    }

    if (body.clear_stock_review === true) {
      fields.push('needs_stock_review = 0');
    }

    if (fields.length === 0) return errorResponse('No changes provided.', 400, 'NO_CHANGES');

    fields.push('updated_at = ?');
    values.push(new Date().toISOString(), orderId);

    const res = await env.DB.prepare(`UPDATE orders SET ${fields.join(', ')} WHERE order_id = ?`)
      .bind(...values)
      .run();

    if (!res?.meta?.changes) return errorResponse('Order not found.', 404, 'ORDER_NOT_FOUND');

    return jsonResponse({ ok: true, order_id: orderId });
  } catch (err) {
    console.error('PATCH /api/admin/orders error:', err);
    return errorResponse('Failed to update order.', 500, 'ADMIN_ORDERS_PATCH_ERROR');
  }
}
