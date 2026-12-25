import {
  jsonResponse,
  errorResponse,
  safeString,
  normalizePhone,
  isValidEmail,
} from '../../server/utils.js';

export async function onRequestPost({ request, env }) {
  try {
    if (!env?.DB) return errorResponse('Database not configured.', 503, 'DB_MISSING');
    let body;
    try {
      body = await request.json();
    } catch {
      return errorResponse('Invalid JSON payload.', 400, 'INVALID_JSON');
    }

    // Simple honeypot spam trap
    if (safeString(body?.website || '', 100)) {
      return jsonResponse({ ok: true, id: 0 });
    }

    const name = safeString(body?.name || '', 100);
    const phone = normalizePhone(body?.phone || '');
    const email = safeString(body?.email || '', 140).toLowerCase();
    const topic = safeString(body?.topic || 'custom-order', 60);
    const message = safeString(body?.message || '', 1500);

    if (name.length < 2) return errorResponse('Please enter your name.', 400, 'INVALID_NAME');
    if (!/^[6-9]\d{9}$/.test(phone)) return errorResponse('Please enter a valid 10-digit Indian mobile number.', 400, 'INVALID_PHONE');
    if (email && !isValidEmail(email)) return errorResponse('Please enter a valid email address.', 400, 'INVALID_EMAIL');
    if (message.length < 8) return errorResponse('Please share a short message about your inquiry or custom design.', 400, 'INVALID_MESSAGE');

    const res = await env.DB.prepare(
      `INSERT INTO inquiries (name, phone, email, topic, message) VALUES (?, ?, ?, ?, ?)`
    )
      .bind(name, phone, email, topic, message)
      .run();

    return jsonResponse({
      ok: true,
      id: res?.meta?.last_row_id || 0,
      message: 'Thank you! Rupali will reach out to you soon on WhatsApp or call.',
    });
  } catch (err) {
    console.error('POST /api/inquiry error:', err);
    return errorResponse('Could not save your inquiry right now. Please WhatsApp us at +91 9403164798.', 500, 'INQUIRY_ERROR');
  }
}
