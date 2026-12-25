// Contact & Custom/Bulk Order Inquiry Form
(function () {
  const form = document.getElementById('contact-form');
  const statusEl = document.getElementById('contact-status');
  if (!form || !statusEl) return;

  const { esc } = window.RuprajStore;

  form.addEventListener('submit', async (e) => {
    e.preventDefault();
    const btn = form.querySelector('button[type="submit"]');
    const origText = btn ? btn.textContent : '';
    if (btn) { btn.disabled = true; btn.textContent = 'Sending...'; }

    const fd = new FormData(form);
    const payload = {
      name: String(fd.get('name') || '').trim(),
      phone: String(fd.get('phone') || '').trim(),
      email: String(fd.get('email') || '').trim(),
      topic: String(fd.get('topic') || 'custom-order'),
      message: String(fd.get('message') || '').trim(),
      website: String(fd.get('website') || '').trim(),
    };

    try {
      const res = await fetch('/api/inquiry', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload),
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok || !data?.ok) {
        statusEl.innerHTML = `<div class="alert alert-error">${esc(data?.error || 'Could not send message. Please WhatsApp +91 9403164798.')}</div>`;
      } else {
        statusEl.innerHTML = `<div class="alert alert-success">✓ ${esc(data.message)}</div>`;
        form.reset();
      }
    } catch {
      statusEl.innerHTML = `<div class="alert alert-error">Network error. Please reach out directly on WhatsApp: <a href="https://wa.me/919403164798" style="text-decoration:underline;font-weight:700;">+91 9403164798</a>.</div>`;
    } finally {
      if (btn) { btn.disabled = false; btn.textContent = origText; }
    }
  });
})();
