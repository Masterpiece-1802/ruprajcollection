// Rupraj Collection Admin Dashboard: Stock Manager, Orders, Invoices, Inquiries, CSV Export
(function () {
  const loginView = document.getElementById('admin-login-view');
  const appView = document.getElementById('admin-app-view');
  if (!loginView || !appView) return;

  const TOKEN_KEY = 'rupraj_admin_token';
  const { esc, formatINR, toast } = window.RuprajStore;

  let token = sessionStorage.getItem(TOKEN_KEY) || '';
  let products = [];
  let orders = [];
  let inquiries = [];
  let activeTab = 'inventory';
  let prodSearchQuery = '';
  const pendingEdits = new Map(); // preserves unsaved stock/price edits while searching/filtering

  async function api(path, options = {}) {
    const res = await fetch(path, {
      ...options,
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${token}`,
        ...(options.headers || {}),
      },
    });
    const data = await res.json().catch(() => ({}));
    if (res.status === 401) {
      sessionStorage.removeItem(TOKEN_KEY);
      token = '';
      showLogin(data?.error || 'Session expired or invalid admin password.');
      throw new Error('Unauthorized');
    }
    if (!res.ok || !data?.ok) {
      throw new Error(data?.error || `Request failed (${res.status})`);
    }
    return data;
  }

  function showLogin(errMsg = '') {
    loginView.hidden = false;
    appView.hidden = true;
    const err = document.getElementById('admin-login-error');
    if (err) {
      err.textContent = errMsg;
      err.hidden = !errMsg;
    }
  }

  function showApp() {
    loginView.hidden = true;
    appView.hidden = false;
  }

  async function loadAll() {
    const unlockBtn = document.querySelector('#admin-login-form button[type="submit"]');
    const wasHidden = appView.hidden;
    if (unlockBtn && wasHidden) {
      unlockBtn.disabled = true;
      unlockBtn.textContent = 'Unlocking...';
    }
    try {
      const [statsRes, prodRes, ordRes, inqRes] = await Promise.all([
        api('/api/admin/stats'),
        api('/api/admin/products'),
        api('/api/admin/orders'),
        api('/api/admin/inquiries'),
      ]);
      products = prodRes.products || [];
      orders = ordRes.orders || [];
      inquiries = inqRes.inquiries || [];
      renderStats(statsRes.stats || {});
      renderTab();
      showApp();
    } catch (err) {
      if (err.message !== 'Unauthorized') {
        if (wasHidden) {
          sessionStorage.removeItem(TOKEN_KEY);
          token = '';
          showLogin(err.message || 'Unable to unlock dashboard right now.');
        } else {
          const box = document.getElementById('admin-alert');
          if (box) { box.innerHTML = `<div class="alert alert-error">${esc(err.message)}</div>`; }
        }
      }
    } finally {
      if (unlockBtn) {
        unlockBtn.disabled = false;
        unlockBtn.textContent = 'Unlock Dashboard';
      }
    }
  }

  function renderStats(s) {
    const wrap = document.getElementById('admin-stats');
    if (!wrap) return;
    wrap.innerHTML = `
      <div class="stat-card">
        <div class="stat-label">Total Revenue (Paid)</div>
        <div class="stat-value">${formatINR(s.revenue_paise || 0, true)}</div>
      </div>
      <div class="stat-card">
        <div class="stat-label">Paid Orders / To Dispatch</div>
        <div class="stat-value">${s.paid_orders || 0} <span style="font-size:1rem;color:var(--ink-muted);">/ ${s.pending_dispatch || 0}</span></div>
      </div>
      <div class="stat-card">
        <div class="stat-label">Stock Health (Units)</div>
        <div class="stat-value">${s.total_units || 0} <span style="font-size:0.9rem;color:var(--danger);">(${s.out_of_stock || 0} out)</span></div>
      </div>
      <div class="stat-card">
        <div class="stat-label">New Inquiries / Alerts</div>
        <div class="stat-value">${s.new_inquiries || 0} <span style="font-size:0.9rem;color:var(--gold-text);">(${s.stock_review_alerts || 0} alerts)</span></div>
      </div>
    `;
  }

  function renderTab() {
    document.querySelectorAll('[data-admin-tab]').forEach((btn) => {
      const active = btn.getAttribute('data-admin-tab') === activeTab;
      btn.className = active ? 'btn btn-primary btn-sm' : 'btn btn-outline btn-sm';
    });

    const content = document.getElementById('admin-tab-content');
    if (!content) return;

    if (activeTab === 'inventory') {
      const renderInventoryRows = () => {
        const tbody = document.getElementById('admin-inv-tbody');
        if (!tbody) return;
        const q = prodSearchQuery.trim().toLowerCase();
        const filtered = products.filter((p) => {
          if (!q) return true;
          return `${p.name_en} ${p.sku} ${p.category}`.toLowerCase().includes(q);
        });
        tbody.innerHTML = filtered
          .map((p) => {
            const draft = pendingEdits.get(p.id) || {};
            const priceVal = draft.price_rupees !== undefined ? draft.price_rupees : Math.round(p.price_paise / 100);
            const stockVal = draft.stock !== undefined ? draft.stock : p.stock;
            const activeVal = draft.is_active !== undefined ? draft.is_active : Boolean(p.is_active);
            const stockNum = stockVal === '' ? NaN : Number(stockVal);
            return `
              <tr data-prod-row="${esc(p.id)}">
                <td>
                  <div style="display:flex;align-items:center;gap:10px;">
                    <img src="${esc(p.image_path)}" alt="${esc(p.name_en)}" style="width:44px;height:48px;object-fit:contain;background:var(--bg-soft);border-radius:6px;padding:2px;">
                    <div>
                      <div style="font-weight:700;">${esc(p.name_en)}</div>
                      <div style="font-size:0.75rem;color:var(--ink-light);">${esc(p.size_label)} • ${esc(p.unit)}</div>
                    </div>
                  </div>
                </td>
                <td><div style="font-weight:600;">${esc(p.sku)}</div><div style="font-size:0.75rem;color:var(--ink-light);">${esc(p.category)}</div></td>
                <td><input type="number" min="1" step="1" class="price-input" data-price-input="${esc(p.id)}" value="${esc(priceVal)}"></td>
                <td>
                  <div style="display:flex;align-items:center;gap:6px;">
                    <input type="number" min="0" max="9999" step="1" class="stock-input" data-stock-input="${esc(p.id)}" value="${esc(stockVal)}">
                    ${stockNum === 0 ? '<span class="status-chip status-failed">Out</span>' : stockNum > 0 && stockNum <= 2 ? '<span class="status-chip status-pending">Low</span>' : ''}
                  </div>
                </td>
                <td><input type="checkbox" data-active-input="${esc(p.id)}" ${activeVal ? 'checked' : ''} style="width:18px;height:18px;accent-color:var(--maroon);"></td>
                <td><button type="button" class="btn btn-primary btn-sm" data-save-prod="${esc(p.id)}">Save</button></td>
              </tr>`;
          })
          .join('');
        if (filtered.length === 0) {
          tbody.innerHTML = `<tr><td colspan="6" style="text-align:center;padding:28px;color:var(--ink-muted);">No designs match "${esc(prodSearchQuery)}".</td></tr>`;
        }
        tbody.querySelectorAll('[data-save-prod]').forEach((btn) => {
          btn.addEventListener('click', () => saveSingleProduct(btn.getAttribute('data-save-prod'), btn));
        });
        tbody.querySelectorAll('[data-stock-input], [data-price-input], [data-active-input]').forEach((inp) => {
          inp.addEventListener('input', () => recordDraftFromRow(inp));
          inp.addEventListener('change', () => recordDraftFromRow(inp));
        });
      };

      const recordDraftFromRow = (inp) => {
        const id = inp.getAttribute('data-stock-input') || inp.getAttribute('data-price-input') || inp.getAttribute('data-active-input');
        if (!id) return;
        const cur = pendingEdits.get(id) || {};
        const stockEl = document.querySelector(`[data-stock-input="${id}"]`);
        const priceEl = document.querySelector(`[data-price-input="${id}"]`);
        const activeEl = document.querySelector(`[data-active-input="${id}"]`);
        if (stockEl) cur.stock = stockEl.value;
        if (priceEl) cur.price_rupees = priceEl.value;
        if (activeEl) cur.is_active = Boolean(activeEl.checked);
        pendingEdits.set(id, cur);
      };

      content.innerHTML = `
        <div style="display:flex;justify-content:space-between;align-items:center;flex-wrap:wrap;gap:12px;margin-bottom:14px;">
          <input type="search" id="admin-prod-search" class="search-input" style="max-width:340px;" placeholder="Filter by SKU, name, or category..." value="${esc(prodSearchQuery)}">
          <div style="display:flex;gap:10px;flex-wrap:wrap;">
            <button type="button" class="btn btn-gold btn-sm" id="save-all-stock-btn">Save All Modified Rows</button>
          </div>
        </div>
        <div class="admin-table-wrap">
          <table class="admin-table">
            <thead>
              <tr>
                <th>Product</th>
                <th>SKU / Category</th>
                <th>Price (₹)</th>
                <th>Stock Qty</th>
                <th>Active</th>
                <th>Action</th>
              </tr>
            </thead>
            <tbody id="admin-inv-tbody"></tbody>
          </table>
        </div>`;

      renderInventoryRows();
      document.getElementById('admin-prod-search')?.addEventListener('input', (e) => {
        prodSearchQuery = e.target.value;
        renderInventoryRows(); // keeps search box focus & cursor intact!
      });
      document.getElementById('save-all-stock-btn')?.addEventListener('click', (e) => saveAllProducts(e.currentTarget));
    } else if (activeTab === 'orders') {
      content.innerHTML = `
        <div style="display:flex;justify-content:space-between;align-items:center;flex-wrap:wrap;gap:12px;margin-bottom:14px;">
          <div style="font-size:0.9rem;color:var(--ink-muted);">Showing ${orders.length} orders (newest first)</div>
          <button type="button" class="btn btn-outline btn-sm" id="export-csv-btn">Export Orders CSV</button>
        </div>
        <div class="admin-table-wrap">
          <table class="admin-table">
            <thead>
              <tr>
                <th>Order / Invoice</th>
                <th>Customer & Address</th>
                <th>Items & Total</th>
                <th>Payment</th>
                <th>Fulfillment & Tracking</th>
              </tr>
            </thead>
            <tbody>
              ${orders.length === 0
                ? '<tr><td colspan="5" style="text-align:center;padding:28px;color:var(--ink-muted);">No orders yet. Once customers check out, paid orders and invoices appear here!</td></tr>'
                : orders
                    .map((o) => {
                      const waText = encodeURIComponent(
                        `Namaste ${o.customer_name}, update from Rupraj Collection for Order ${o.order_id} (${o.invoice_no || ''}): Status is ${o.fulfillment_status}. ${o.tracking_note || ''}`
                      );
                      return `
                      <tr>
                        <td>
                          <strong>${esc(o.order_id)}</strong><br>
                          <span style="font-size:0.78rem;color:var(--maroon);font-weight:700;">${esc(o.invoice_no || '—')}</span><br>
                          <span style="font-size:0.72rem;color:var(--ink-light);">${esc((o.created_at || '').slice(0, 10))}</span>
                          ${o.needs_stock_review ? '<div class="status-chip status-failed" style="margin-top:4px;">Check Stock!</div>' : ''}
                          ${o.invoice_url ? `<div style="margin-top:6px;"><a href="${esc(o.invoice_url)}" target="_blank" style="color:var(--maroon);text-decoration:underline;font-size:0.78rem;font-weight:700;">Invoice / PDF ↗</a></div>` : ''}
                        </td>
                        <td style="font-size:0.82rem;">
                          <strong>${esc(o.customer_name)}</strong><br>
                          +91 ${esc(o.customer_phone)}<br>
                          ${esc(o.city)}, ${esc(o.state)} – ${esc(o.pincode)}<br>
                          <a href="https://wa.me/91${esc(o.customer_phone)}?text=${waText}" target="_blank" rel="noopener" style="color:#1c8549;font-weight:700;text-decoration:underline;">WhatsApp ↗</a>
                        </td>
                        <td style="font-size:0.82rem;">
                          ${(o.items || []).map((it) => `${esc(it.name_en)} × ${Number(it.quantity)}`).join('<br>')}
                          <div style="margin-top:4px;font-weight:800;color:var(--maroon);" class="tabular-nums">${formatINR(o.total_paise, true)}</div>
                        </td>
                        <td><span class="status-chip status-${esc(o.status)}">${esc(o.status)}</span></td>
                        <td>
                          <select class="form-select" style="padding:6px;font-size:0.8rem;margin-bottom:6px;" data-order-status="${esc(o.order_id)}">
                            ${['new', 'confirmed', 'crafting', 'packed', 'shipped', 'delivered', 'cancelled']
                              .map((st) => `<option value="${st}" ${o.fulfillment_status === st ? 'selected' : ''}>${st}</option>`)
                              .join('')}
                          </select>
                          <input type="text" class="form-input" style="padding:6px;font-size:0.78rem;margin-bottom:6px;" placeholder="Courier / tracking ID..." data-order-track="${esc(o.order_id)}" value="${esc(o.tracking_note || '')}">
                          <button type="button" class="btn btn-primary btn-sm" data-save-order="${esc(o.order_id)}">Update</button>
                        </td>
                      </tr>`;
                    })
                    .join('')}
            </tbody>
          </table>
        </div>`;

      document.getElementById('export-csv-btn')?.addEventListener('click', exportOrdersCsv);
      document.querySelectorAll('[data-save-order]').forEach((btn) => {
        btn.addEventListener('click', () => saveOrder(btn.getAttribute('data-save-order'), btn));
      });
    } else if (activeTab === 'inquiries') {
      content.innerHTML = `
        <div class="admin-table-wrap">
          <table class="admin-table">
            <thead><tr><th>Date</th><th>Name & Phone</th><th>Topic</th><th>Message</th><th>Status</th></tr></thead>
            <tbody>
              ${inquiries.length === 0
                ? '<tr><td colspan="5" style="text-align:center;padding:28px;color:var(--ink-muted);">No inquiries yet.</td></tr>'
                : inquiries
                    .map(
                      (q) => `
                <tr>
                  <td style="font-size:0.78rem;">${esc((q.created_at || '').slice(0, 10))}</td>
                  <td><strong>${esc(q.name)}</strong><br><a href="https://wa.me/91${esc(q.phone)}" target="_blank" style="color:#1c8549;font-weight:700;">+91 ${esc(q.phone)} ↗</a><br><span style="font-size:0.76rem;color:var(--ink-light);">${esc(q.email || '')}</span></td>
                  <td>${esc(q.topic)}</td>
                  <td style="max-width:320px;font-size:0.84rem;">${esc(q.message)}</td>
                  <td>
                    <select class="form-select" style="padding:6px;font-size:0.8rem;" data-inq-status="${q.id}">
                      ${['new', 'contacted', 'closed'].map((s) => `<option value="${s}" ${q.status === s ? 'selected' : ''}>${s}</option>`).join('')}
                    </select>
                  </td>
                </tr>`
                    )
                    .join('')}
            </tbody>
          </table>
        </div>`;
      document.querySelectorAll('[data-inq-status]').forEach((sel) => {
        sel.addEventListener('change', async () => {
          try {
            await api('/api/admin/inquiries', {
              method: 'PATCH',
              body: JSON.stringify({ id: Number(sel.getAttribute('data-inq-status')), status: sel.value }),
            });
            toast('Inquiry updated!');
          } catch (err) {
            toast(err.message);
          }
        });
      });
    }
  }

  async function saveSingleProduct(id, btn) {
    const rawStock = document.querySelector(`[data-stock-input="${id}"]`)?.value ?? '';
    const rawPrice = document.querySelector(`[data-price-input="${id}"]`)?.value ?? '';
    const stock = rawStock.trim() === '' ? NaN : Number(rawStock);
    const price_rupees = rawPrice.trim() === '' ? NaN : Number(rawPrice);
    const is_active = Boolean(document.querySelector(`[data-active-input="${id}"]`)?.checked);
    if (!Number.isInteger(stock) || stock < 0 || stock > 9999) {
      toast('Enter a valid whole stock number (0–9999).');
      return;
    }
    if (!Number.isFinite(price_rupees) || price_rupees < 1) {
      toast('Enter a valid price (₹1 or higher).');
      return;
    }
    const orig = btn.textContent;
    btn.disabled = true; btn.textContent = '...';
    try {
      await api('/api/admin/products', {
        method: 'PATCH',
        body: JSON.stringify({ id, stock, price_rupees, is_active }),
      });
      const p = products.find((x) => x.id === id);
      if (p) { p.stock = stock; p.price_paise = Math.round(price_rupees * 100); p.is_active = is_active ? 1 : 0; }
      pendingEdits.delete(id);
      toast(`✓ Saved ${p?.sku || id} (stock: ${stock}, ₹${price_rupees})`);
      try { renderStats((await api('/api/admin/stats')).stats || {}); } catch {}
    } catch (err) {
      toast(err.message);
    } finally {
      btn.disabled = false; btn.textContent = orig;
    }
  }

  async function saveAllProducts(btn) {
    const updates = [];
    for (const p of products) {
      const draft = pendingEdits.get(p.id);
      if (!draft) continue;
      const stock = draft.stock !== undefined ? (String(draft.stock).trim() === '' ? NaN : Number(draft.stock)) : p.stock;
      const price_rupees = draft.price_rupees !== undefined ? (String(draft.price_rupees).trim() === '' ? NaN : Number(draft.price_rupees)) : Math.round(p.price_paise / 100);
      const is_active = draft.is_active !== undefined ? Boolean(draft.is_active) : Boolean(p.is_active);
      if (!Number.isInteger(stock) || stock < 0 || stock > 9999 || !Number.isFinite(price_rupees) || price_rupees < 1) {
        toast(`Fix invalid stock/price for ${p.sku} before saving.`);
        return;
      }
      if (
        p.stock !== stock ||
        Math.round(p.price_paise / 100) !== Math.round(price_rupees) ||
        Boolean(p.is_active) !== is_active
      ) {
        updates.push({ id: p.id, stock, price_rupees, is_active });
      }
    }
    if (updates.length === 0) {
      toast('No changes to save.');
      return;
    }
    const orig = btn ? btn.textContent : '';
    if (btn) { btn.disabled = true; btn.textContent = 'Saving...'; }
    try {
      await api('/api/admin/products', { method: 'PATCH', body: JSON.stringify({ updates }) });
      pendingEdits.clear();
      toast(`✓ Updated ${updates.length} products!`);
      await loadAll();
    } catch (err) {
      toast(err.message);
    } finally {
      if (btn) { btn.disabled = false; btn.textContent = orig; }
    }
  }

  async function saveOrder(orderId, btn) {
    const fulfillment_status = document.querySelector(`[data-order-status="${orderId}"]`)?.value;
    const tracking_note = document.querySelector(`[data-order-track="${orderId}"]`)?.value || '';
    btn.disabled = true; btn.textContent = '...';
    try {
      await api('/api/admin/orders', {
        method: 'PATCH',
        body: JSON.stringify({ order_id: orderId, fulfillment_status, tracking_note, clear_stock_review: true }),
      });
      toast(`✓ Order ${orderId} updated to ${fulfillment_status}`);
      await loadAll();
    } catch (err) {
      toast(err.message);
    } finally {
      btn.disabled = false; btn.textContent = 'Update';
    }
  }

  function exportOrdersCsv() {
    const headers = ['Order ID', 'Invoice No', 'Date', 'Status', 'Fulfillment', 'Customer', 'Phone', 'Email', 'City', 'State', 'Pincode', 'Subtotal INR', 'Shipping INR', 'Total INR', 'Items'];
    const csvCell = (v) => `"${String(v ?? '').replace(/"/g, '""')}"`;
    const rows = orders.map((o) => [
      o.order_id, o.invoice_no || '', o.created_at || '', o.status, o.fulfillment_status,
      o.customer_name, o.customer_phone, o.customer_email, o.city, o.state, o.pincode,
      o.subtotal_paise / 100, o.shipping_paise / 100, o.total_paise / 100,
      (o.items || []).map((i) => `${i.name_en} x${i.quantity}`).join('; '),
    ].map(csvCell).join(','));
    const csv = [headers.map(csvCell).join(','), ...rows].join('\n');
    const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' });
    const a = document.createElement('a');
    a.href = URL.createObjectURL(blob);
    a.download = `rupraj-orders-${new Date().toISOString().slice(0, 10)}.csv`;
    a.click();
  }

  document.getElementById('admin-login-form')?.addEventListener('submit', async (e) => {
    e.preventDefault();
    const pwd = document.getElementById('admin-password')?.value?.trim() || '';
    if (!pwd) return showLogin('Please enter the admin password.');
    token = pwd;
    sessionStorage.setItem(TOKEN_KEY, token);
    await loadAll();
  });

  document.getElementById('admin-logout-btn')?.addEventListener('click', () => {
    sessionStorage.removeItem(TOKEN_KEY);
    token = '';
    showLogin('');
  });

  document.querySelectorAll('[data-admin-tab]').forEach((btn) => {
    btn.addEventListener('click', () => {
      activeTab = btn.getAttribute('data-admin-tab');
      renderTab();
    });
  });

  if (token) loadAll();
  else showLogin('');
})();
