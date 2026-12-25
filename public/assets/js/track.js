// Order Tracking & Invoice Lookup
(function () {
  const form = document.getElementById('track-form');
  const result = document.getElementById('track-result');
  if (!form || !result) return;

  const { esc, formatINR } = window.RuprajStore;

  const STEPS = ['confirmed', 'crafting', 'packed', 'shipped', 'delivered'];
  const STEP_LABELS = {
    confirmed: 'Order Confirmed',
    crafting: 'Handmaking & Quality Check',
    packed: 'Safely Packed',
    shipped: 'Shipped',
    delivered: 'Delivered',
  };

  form.addEventListener('submit', async (e) => {
    e.preventDefault();
    const fd = new FormData(form);
    const order_id = String(fd.get('order_id') || '').trim();
    const contact = String(fd.get('contact') || '').trim();

    result.innerHTML = `<div class="alert alert-warn">Checking your order status...</div>`;
    try {
      const res = await fetch('/api/track-order', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ order_id, contact }),
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok || !data?.ok) {
        result.innerHTML = `<div class="alert alert-error">${esc(data?.error || 'Order not found.')}</div>`;
        return;
      }

      const o = data.order;
      const curIdx = STEPS.indexOf(o.fulfillment_status);
      const items = Array.isArray(o.items) ? o.items : [];

      result.innerHTML = `
        <div class="card-panel" style="margin-top:24px;">
          <div style="display:flex;justify-content:space-between;align-items:center;flex-wrap:wrap;gap:12px;margin-bottom:18px;">
            <div>
              <div style="font-size:0.78rem;color:var(--ink-light);text-transform:uppercase;font-weight:700;">Order ID</div>
              <h3 style="margin:2px 0 0;font-family:var(--font-display);font-size:1.45rem;color:var(--maroon);">${esc(o.order_id)}</h3>
            </div>
            <div style="display:flex;gap:10px;align-items:center;">
              <span class="status-chip status-${esc(o.status)}">${esc(o.status)}</span>
              ${data.invoice_url ? `<a href="${esc(data.invoice_url)}" class="btn btn-primary btn-sm">View Invoice / PDF</a>` : ''}
            </div>
          </div>

          <div style="display:grid;grid-template-columns:repeat(auto-fit,minmax(130px,1fr));gap:8px;margin-bottom:20px;">
            ${STEPS.map((st, idx) => {
              const done = curIdx >= idx && o.status === 'paid';
              return `<div style="padding:10px 12px;border-radius:10px;font-size:0.82rem;font-weight:700;text-align:center;border:1px solid ${done ? 'var(--green)' : 'var(--border)'};background:${done ? 'var(--green-soft)' : 'var(--bg)'};color:${done ? 'var(--green)' : 'var(--ink-light)'};">${done ? '✓ ' : ''}${esc(STEP_LABELS[st])}</div>`;
            }).join('')}
          </div>

          ${o.tracking_note ? `<div class="alert alert-success"><strong>Tracking / Courier Note:</strong> ${esc(o.tracking_note)}</div>` : ''}

          <div style="font-size:0.9rem;color:var(--ink-muted);margin-bottom:12px;">
            <strong>Delivering to:</strong> ${esc(o.customer_name)}, ${esc(o.city)}, ${esc(o.state)} – ${esc(o.pincode)}<br>
            <strong>Estimated Delivery:</strong> 15–20 days from order confirmation.
          </div>

          <div style="border-top:1px solid var(--border);padding-top:12px;">
            ${items.map((it) => `<div style="display:flex;justify-content:space-between;padding:5px 0;font-size:0.9rem;"><span>${esc(it.name_en)} × ${Number(it.quantity)}</span><strong class="tabular-nums">${formatINR(it.line_total_paise, true)}</strong></div>`).join('')}
            <div style="display:flex;justify-content:space-between;padding:8px 0 0;border-top:1px solid var(--border);margin-top:8px;font-size:1.05rem;font-weight:800;color:var(--maroon);">
              <span>Total</span><span class="tabular-nums">${formatINR(o.total_paise, true)}</span>
            </div>
          </div>

          <div style="margin-top:16px;font-size:0.84rem;background:#fff8ec;border:1px solid #ecc684;border-radius:8px;padding:12px;">
            📹 <strong>Reminder:</strong> Please record a continuous, uncut 360° unboxing video while opening your sealed parcel. Required for any damage claim.
          </div>
        </div>
      `;
    } catch {
      result.innerHTML = `<div class="alert alert-error">Could not connect right now. Please WhatsApp us on +91 9403164798.</div>`;
    }
  });
})();
