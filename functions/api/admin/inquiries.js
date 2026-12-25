import { jsonResponse, errorResponse, verifyAdmin, safeString } from '../../../server/utils.js';

export async function onRequestGet({ request, env }) {
  try {
    const auth = await verifyAdmin(request, env);
    if (!auth.ok) return errorResponse(auth.error, auth.status, 'UNAUTHORIZED');
    if (!env?.DB) return errorResponse('Database not configured.', 503, 'DB_MISSING');

    const { results } = await env.DB.prepare(
      'SELECT * FROM inquiries ORDER BY created_at DESC LIMIT 200'
    ).all();
    return jsonResponse({ ok: true, inquiries: results || [] });
  } catch (err) {
    console.error('GET /api/admin/inquiries error:', err);
    return errorResponse('Failed to load inquiries.', 500, 'ADMIN_INQUIRIES_ERROR');
  }
}

export async function onRequestPatch({ request, env }) {
  try {
    const auth = await verifyAdmin(request, env);
    if (!auth.ok) return errorResponse(auth.error, auth.status, 'UNAUTHORIZED');
    if (!env?.DB) return errorResponse('Database not configured.', 503, 'DB_MISSING');

    const body = await request.json().catch(() => ({}));
    const id = Number(body?.id);
    const status = safeString(body?.status || '', 20);
    if (!Number.isInteger(id) || !['new', 'contacted', 'closed'].includes(status)) {
      return errorResponse('Invalid inquiry update.', 400, 'INVALID_UPDATE');
    }

    await env.DB.prepare('UPDATE inquiries SET status = ? WHERE id = ?').bind(status, id).run();
    return jsonResponse({ ok: true, id, status });
  } catch (err) {
    console.error('PATCH /api/admin/inquiries error:', err);
    return errorResponse('Failed to update inquiry.', 500, 'ADMIN_INQUIRIES_PATCH_ERROR');
  }
}
