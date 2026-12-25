// Live Server-Backed Printable Invoice Renderer
(function () {
  const wrap = document.getElementById('invoice-container');
  if (!wrap) return;

  const params = new URLSearchParams(window.location.search);
  const orderId = params.get('order') || '';
  const token = params.get('token') || '';
  const { esc, formatINR } = window.RuprajStore;

  function fmtDate(iso) {
    if (!iso) return '—';
    try {
      return new Intl.DateTimeFormat('en-IN', {
        day: '2-digit', month: 'short', year: 'numeric', hour: '2-digit', minute: '2-digit',
        timeZone: 'Asia/Kolkata',
      }).format(new Date(iso)) + ' IST';
    } catch {
      return iso;
    }
  }

  async function loadInvoice() {
    if (!orderId) {
      wrap.innerHTML = `<div class="alert alert-warn">No Order ID provided. Look up your invoice from the <a href="/track-order/" style="text-decoration:underline;font-weight:700;">Track Order</a> page.</div>`;
      return;
    }

    const headers = {};
    const adminTok = sessionStorage.getItem('rupraj_admin_token');
    if (adminTok) headers.Authorization = `Bearer ${adminTok}`;

    try {
      const url = `/api/order-invoice?order=${encodeURIComponent(orderId)}&token=${encodeURIComponent(token)}`;
      const res = await fetch(url, { headers });
      const data = await res.json().catch(() => ({}));
      if (!res.ok || !data?.ok) {
        throw new Error(data?.error || 'Could not load this invoice.');
      }

      const o = data.order;
      const s = data.seller;
      const items = Array.isArray(o.items) ? o.items : [];
      const paidBadge =
        o.status === 'paid'
          ? '<span class="inv-badge">PAID • VERIFIED</span>'
          : `<span class="inv-badge" style="background:#fff5e3;color:#945806;border-color:#f0d090;">${esc(o.status.toUpperCase())}</span>`;

      document.title = `Invoice ${o.invoice_no || o.order_id} | Rupraj Collection`;

      wrap.innerHTML = `
        <div class="invoice-toolbar">
          <a href="/track-order/" class="btn btn-outline btn-sm">← Track Order</a>
          <div style="display:flex;gap:10px;flex-wrap:wrap;">
            <button type="button" class="btn btn-primary btn-sm" id="print-invoice-btn">🖨️ Print / Save as PDF</button>
          </div>
        </div>
        <div class="invoice-sheet">
          <div class="inv-head">
            <div>
              <h1 class="inv-brand">${esc(s.name)}</h1>
              <div style="font-size:0.9rem;color:var(--gold-text);font-weight:600;margin-bottom:6px;">${esc(s.tagline)}</div>
              <div style="font-size:0.84rem;color:var(--ink-muted);line-height:1.55;">
                Proprietor: ${esc(s.proprietor)}<br>
                ${esc(s.address)}<br>
                Phone / WhatsApp: ${esc(s.phone)} | ${esc(s.email)}
              </div>
            </div>
            <div style="text-align:right;">
              <div style="font-size:0.78rem;text-transform:uppercase;letter-spacing:0.1em;color:var(--ink-light);font-weight:700;">Tax-Free Retail Invoice</div>
              <div style="font-size:1.25rem;font-weight:800;color:var(--maroon);margin:4px 0 8px;" class="tabular-nums">${esc(o.invoice_no || 'Pending Payment')}</div>
              ${paidBadge}
              <div style="font-size:0.82rem;color:var(--ink-muted);margin-top:8px;">
                <strong>Order ID:</strong> ${esc(o.order_id)}<br>
                <strong>Date:</strong> ${esc(fmtDate(o.paid_at || o.created_at))}
              </div>
            </div>
          </div>

          <div class="inv-grid">
            <div>
              <div style="font-size:0.74rem;text-transform:uppercase;letter-spacing:0.08em;color:var(--ink-light);font-weight:700;margin-bottom:6px;">Billed & Shipped To</div>
              <div style="line-height:1.6;">
                <strong>${esc(o.customer_name)}</strong><br>
                ${esc(o.address_line1)}${o.address_line2 ? ', ' + esc(o.address_line2) : ''}<br>
                ${esc(o.city)}, ${esc(o.state)} – ${esc(o.pincode)}<br>
                Phone: +91 ${esc(o.customer_phone)}<br>
                Email: ${esc(o.customer_email)}
              </div>
            </div>
            <div>
              <div style="font-size:0.74rem;text-transform:uppercase;letter-spacing:0.08em;color:var(--ink-light);font-weight:700;margin-bottom:6px;">Payment & Delivery Details</div>
              <div style="line-height:1.6;">
                <strong>Payment Gateway:</strong> Razorpay<br>
                <strong>Payment ID:</strong> <span class="tabular-nums">${esc(o.razorpay_payment_id || '—')}</span><br>
                <strong>Status:</strong> ${esc(o.fulfillment_status)}<br>
                <strong>Estimated Delivery:</strong> 15–20 days (Handmade)<br>
                ${o.tracking_note ? `<strong>Tracking:</strong> ${esc(o.tracking_note)}` : ''}
              </div>
            </div>
          </div>

          <table class="inv-table">
            <thead>
              <tr>
                <th>#</th>
                <th>Product Description</th>
                <th>SKU</th>
                <th style="text-align:center;">Qty</th>
                <th style="text-align:right;">Rate</th>
                <th style="text-align:right;">Amount</th>
              </tr>
            </thead>
            <tbody>
              ${items
                .map(
                  (it, i) => `
                <tr>
                  <td>${i + 1}</td>
                  <td>
                    <strong>${esc(it.name_en)}</strong>
                    ${it.size_label ? `<div style="font-size:0.78rem;color:var(--ink-muted);">${esc(it.size_label)} • ${esc(it.unit || 'single')}</div>` : ''}
                  </td>
                  <td style="font-size:0.82rem;color:var(--ink-muted);">${esc(it.sku)}</td>
                  <td style="text-align:center;" class="tabular-nums">${Number(it.quantity)}</td>
                  <td style="text-align:right;" class="tabular-nums">${formatINR(it.unit_price_paise, true)}</td>
                  <td style="text-align:right;font-weight:700;" class="tabular-nums">${formatINR(it.line_total_paise, true)}</td>
                </tr>`
                )
                .join('')}
            </tbody>
          </table>

          <div class="inv-totals">
            <div class="inv-totals-row"><span>Subtotal</span><span class="tabular-nums">${formatINR(o.subtotal_paise, true)}</span></div>
            <div class="inv-totals-row"><span>Pan-India Delivery</span><span class="tabular-nums">${o.shipping_paise === 0 ? 'FREE' : formatINR(o.shipping_paise, true)}</span></div>
            <div class="inv-totals-row grand"><span>Grand Total Paid</span><span class="tabular-nums">${formatINR(o.total_paise, true)}</span></div>
          </div>

          ${o.notes ? `<div style="margin-top:16px;font-size:0.86rem;background:#faf6f0;padding:10px 14px;border-radius:8px;"><strong>Customer Note:</strong> ${esc(o.notes)}</div>` : ''}

          <div class="inv-foot">
            <strong>Important Delivery & Return Policy Note:</strong><br>
            • Each woolen rangoli is handcrafted in small batches in Nashik. Estimated delivery is <strong>15–20 days</strong>.<br>
            • <strong>Mandatory Proof for Damage Claims:</strong> Please record a continuous, uncut 360° unboxing video starting from the sealed parcel showing the shipping label. Returns/replacements are NOT accepted without unboxing video proof or after 48 hours of delivery.<br>
            • Wash gently by hand in cold water with mild soap and dry flat in shade. Slight handmade variations are natural.<br>
            • This is a computer-generated invoice from <strong>${esc(s.website)}</strong> and does not require a physical signature. Thank you for supporting handmade Indian artisans!
          </div>
        </div>
      `;

      document.getElementById('print-invoice-btn')?.addEventListener('click', () => window.print());
    } catch (err) {
      wrap.innerHTML = `<div class="alert alert-error">${esc(err.message)}</div>
        <a href="/track-order/" class="btn btn-outline btn-sm">Try Order Lookup</a>`;
    }
  }

  loadInvoice();
})();
