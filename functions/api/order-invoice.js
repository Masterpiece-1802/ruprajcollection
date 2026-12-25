import {
  jsonResponse,
  errorResponse,
  safeString,
  verifyInvoiceToken,
  verifyAdmin,
  sanitizePublicOrder,
} from '../../server/utils.js';

export async function onRequestGet({ request, env }) {
  try {
    if (!env?.DB) return errorResponse('Database not configured.', 503, 'DB_MISSING');
    const url = new URL(request.url);
    const orderId = safeString(url.searchParams.get('order') || '', 60);
    const token = safeString(url.searchParams.get('token') || '', 80);

    if (!orderId) return errorResponse('Order ID is required.', 400, 'MISSING_ORDER');

    // Authorized by signed invoice token OR valid admin Bearer token
    const isAdmin = (await verifyAdmin(request, env)).ok;
    const isTokenValid = token ? await verifyInvoiceToken(orderId, token, env) : false;

    if (!isAdmin && !isTokenValid) {
      return errorResponse('Invalid or missing invoice access token.', 401, 'UNAUTHORIZED');
    }

    const order = await env.DB.prepare('SELECT * FROM orders WHERE order_id = ?').bind(orderId).first();
    if (!order) return errorResponse('Order not found.', 404, 'ORDER_NOT_FOUND');

    return jsonResponse({
      ok: true,
      order: sanitizePublicOrder(order),
      seller: {
        name: 'Rupraj Collection',
        tagline: 'Handmade Woolen Rangoli by Rupali',
        proprietor: 'Rupali Raju Shirsath',
        phone: '+91 9403164798',
        email: env.STORE_EMAIL || 'ruprajcollection@gmail.com',
        address: 'Aakar Elite, Near Ved Mandir, Tidke Colony, Nashik - 422002, Maharashtra, India',
        website: env.SITE_URL || 'https://ruprajcollection.pages.dev',
      },
    });
  } catch (err) {
    console.error('GET /api/order-invoice error:', err);
    return errorResponse('Could not load invoice.', 500, 'INVOICE_ERROR');
  }
}
