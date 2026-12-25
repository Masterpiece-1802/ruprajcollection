import {
  jsonResponse,
  errorResponse,
  getShippingConfig,
} from '../../server/utils.js';

export async function onRequestGet({ env }) {
  try {
    if (!env?.DB) {
      return errorResponse('Database binding DB is not configured.', 503, 'DB_MISSING');
    }

    const { results } = await env.DB.prepare(
      `SELECT id, sku, slug, name_en, name_hi, name_mr, category, unit, size_label,
              price_paise, stock, is_active, image_path, sort_order, updated_at
       FROM products
       WHERE is_active = 1
       ORDER BY sort_order ASC, sku ASC`
    ).all();

    const shipping = getShippingConfig(env);

    return jsonResponse(
      {
        ok: true,
        products: (results || []).map((p) => ({
          id: p.id,
          sku: p.sku,
          slug: p.slug,
          name_en: p.name_en,
          price_paise: p.price_paise,
          price: p.price_paise / 100,
          stock: p.stock,
          in_stock: p.stock > 0,
          is_active: p.is_active === 1,
          updated_at: p.updated_at,
        })),
        shipping: {
          free_threshold_paise: shipping.freeShippingThresholdPaise,
          charge_paise: shipping.shippingChargePaise,
        },
      },
      200,
      { 'Cache-Control': 'public, max-age=10, stale-while-revalidate=30' }
    );
  } catch (err) {
    console.error('GET /api/products error:', err);
    return errorResponse('Unable to load live inventory right now.', 500, 'DB_ERROR');
  }
}
