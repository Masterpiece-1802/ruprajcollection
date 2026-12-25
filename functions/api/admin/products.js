import { jsonResponse, errorResponse, verifyAdmin, safeString } from '../../../server/utils.js';

export async function onRequestGet({ request, env }) {
  try {
    const auth = await verifyAdmin(request, env);
    if (!auth.ok) return errorResponse(auth.error, auth.status, 'UNAUTHORIZED');
    if (!env?.DB) return errorResponse('Database not configured.', 503, 'DB_MISSING');

    const { results } = await env.DB.prepare(
      `SELECT id, sku, slug, name_en, category, unit, size_label, price_paise, stock, is_active, image_path, sort_order, updated_at
       FROM products
       ORDER BY sort_order ASC, sku ASC`
    ).all();

    return jsonResponse({ ok: true, products: results || [] });
  } catch (err) {
    console.error('GET /api/admin/products error:', err);
    return errorResponse('Failed to fetch products.', 500, 'ADMIN_PRODUCTS_GET_ERROR');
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

    const updates = Array.isArray(body?.updates) ? body.updates : [body];
    if (updates.length === 0 || updates.length > 100) {
      return errorResponse('Provide between 1 and 100 product updates.', 400, 'INVALID_UPDATES');
    }

    const nowIso = new Date().toISOString();
    const stmts = [];

    for (const u of updates) {
      const id = safeString(String(u?.id || ''), 80);
      if (!id) return errorResponse('Product id is required for each update.', 400, 'MISSING_ID');

      const fields = [];
      const values = [];

      if (u.stock !== undefined) {
        const stock = Number(u.stock);
        if (!Number.isInteger(stock) || stock < 0 || stock > 9999) {
          return errorResponse(`Invalid stock value for ${id}. Must be an integer 0–9999.`, 400, 'INVALID_STOCK');
        }
        fields.push('stock = ?');
        values.push(stock);
      }

      if (u.price_rupees !== undefined) {
        const priceRupees = Number(u.price_rupees);
        if (!Number.isFinite(priceRupees) || priceRupees < 1 || priceRupees > 500000) {
          return errorResponse(`Invalid price for ${id}.`, 400, 'INVALID_PRICE');
        }
        fields.push('price_paise = ?');
        values.push(Math.round(priceRupees * 100));
      } else if (u.price_paise !== undefined) {
        const pricePaise = Number(u.price_paise);
        if (!Number.isInteger(pricePaise) || pricePaise < 100 || pricePaise > 50000000) {
          return errorResponse(`Invalid price_paise for ${id}.`, 400, 'INVALID_PRICE');
        }
        fields.push('price_paise = ?');
        values.push(pricePaise);
      }

      if (u.is_active !== undefined) {
        fields.push('is_active = ?');
        values.push(u.is_active ? 1 : 0);
      }

      if (fields.length === 0) continue;

      fields.push('updated_at = ?');
      values.push(nowIso, id);

      stmts.push(
        env.DB.prepare(`UPDATE products SET ${fields.join(', ')} WHERE id = ?`).bind(...values)
      );
    }

    if (stmts.length === 0) {
      return errorResponse('No valid fields to update.', 400, 'NO_CHANGES');
    }

    await env.DB.batch(stmts);
    return jsonResponse({ ok: true, updated_count: stmts.length, updated_at: nowIso });
  } catch (err) {
    console.error('PATCH /api/admin/products error:', err);
    return errorResponse('Failed to update product inventory.', 500, 'ADMIN_PRODUCTS_PATCH_ERROR');
  }
}
