import { jsonResponse, errorResponse, verifyAdmin } from '../../../server/utils.js';

export async function onRequestGet({ request, env }) {
  try {
    const auth = await verifyAdmin(request, env);
    if (!auth.ok) return errorResponse(auth.error, auth.status, 'UNAUTHORIZED');
    if (!env?.DB) return errorResponse('Database not configured.', 503, 'DB_MISSING');

    const [ordersAgg, productAgg, inqAgg] = await Promise.all([
      env.DB.prepare(
        `SELECT
           COUNT(*) AS total_orders,
           SUM(CASE WHEN status = 'paid' THEN 1 ELSE 0 END) AS paid_orders,
           SUM(CASE WHEN status = 'paid' THEN total_paise ELSE 0 END) AS revenue_paise,
           SUM(CASE WHEN status = 'paid' AND fulfillment_status IN ('new', 'confirmed', 'crafting') THEN 1 ELSE 0 END) AS pending_dispatch,
           SUM(CASE WHEN needs_stock_review = 1 THEN 1 ELSE 0 END) AS stock_review_alerts
         FROM orders`
      ).first(),
      env.DB.prepare(
        `SELECT
           COUNT(*) AS total_products,
           SUM(CASE WHEN stock = 0 THEN 1 ELSE 0 END) AS out_of_stock,
           SUM(CASE WHEN stock > 0 AND stock <= 2 THEN 1 ELSE 0 END) AS low_stock,
           SUM(stock) AS total_units
         FROM products`
      ).first(),
      env.DB.prepare(
        `SELECT COUNT(*) AS new_inquiries FROM inquiries WHERE status = 'new'`
      ).first(),
    ]);

    return jsonResponse({
      ok: true,
      stats: {
        total_orders: Number(ordersAgg?.total_orders || 0),
        paid_orders: Number(ordersAgg?.paid_orders || 0),
        revenue_paise: Number(ordersAgg?.revenue_paise || 0),
        pending_dispatch: Number(ordersAgg?.pending_dispatch || 0),
        stock_review_alerts: Number(ordersAgg?.stock_review_alerts || 0),
        total_products: Number(productAgg?.total_products || 0),
        out_of_stock: Number(productAgg?.out_of_stock || 0),
        low_stock: Number(productAgg?.low_stock || 0),
        total_units: Number(productAgg?.total_units || 0),
        new_inquiries: Number(inqAgg?.new_inquiries || 0),
      },
    });
  } catch (err) {
    console.error('GET /api/admin/stats error:', err);
    return errorResponse('Failed to load dashboard stats.', 500, 'STATS_ERROR');
  }
}
