// Secure Checkout Engine: Server-Recalculated Order + Razorpay Checkout + Invoice Redirect
(function () {
  const form = document.getElementById('checkout-form');
  if (!form) return;

  const summaryWrap = document.getElementById('checkout-summary');
  const errorBox = document.getElementById('checkout-error');
  const payBtn = document.getElementById('checkout-pay-btn');
  const successBox = document.getElementById('checkout-success');
  const mainGrid = document.getElementById('checkout-grid');

  function showError(msg) {
    if (!errorBox) return;
    errorBox.textContent = msg;
    errorBox.hidden = false;
    errorBox.scrollIntoView({ behavior: 'smooth', block: 'center' });
  }

  function clearError() {
    if (!errorBox) return;
    errorBox.hidden = true;
    errorBox.textContent = '';
  }

  function renderSummary() {
    if (!summaryWrap) return;
    const { esc, formatINR, getCartTotals } = window.RuprajStore;
    const { t, localized } = window.RuprajI18n;
    const totals = getCartTotals();

    if (totals.items.length === 0 && successBox?.hidden !== false) {
      summaryWrap.innerHTML = `<p style="color:var(--ink-muted);">${esc(t('cart.emptyTitle'))}</p>
        <a href="/shop/" class="btn btn-primary btn-sm">${esc(t('cart.continueShopping'))}</a>`;
      if (payBtn) payBtn.disabled = true;
      return;
    }

    if (payBtn) payBtn.disabled = false;

    summaryWrap.innerHTML = `
      <div class="ship-meter" style="margin:0 -28px 18px;border-top:1px solid var(--border);">
        <div class="ship-meter-text ${totals.freeUnlocked ? 'unlocked' : ''}">
          ${totals.freeUnlocked
            ? '🎉 ' + esc(t('cart.freeShipUnlock'))
            : '🚚 ' + esc(t('cart.freeShipRemaining', { amount: formatINR(totals.remainingForFreePaise, true) }))}
        </div>
        <div class="ship-track"><div class="ship-fill ${totals.freeUnlocked ? 'unlocked' : ''}" style="width:${totals.freeProgressPct}%"></div></div>
      </div>
      <div style="display:flex;flex-direction:column;gap:10px;margin-bottom:16px;">
        ${totals.items
          .map(
            (it) => `
          <div style="display:grid;grid-template-columns:52px 1fr auto;gap:10px;align-items:center;font-size:0.88rem;padding-bottom:10px;border-bottom:1px solid var(--border);">
            <img src="${esc(it.product.thumb)}" alt="" style="width:52px;height:58px;object-fit:contain;background:var(--bg-soft);border-radius:6px;padding:2px;">
            <div>
              <div style="font-weight:600;line-height:1.25;">${esc(localized(it.product.name))}</div>
              <div style="font-size:0.78rem;color:var(--ink-light);">Qty ${it.quantity} × ${formatINR(it.unitPaise, true)}</div>
            </div>
            <div style="font-weight:700;" class="tabular-nums">${formatINR(it.linePaise, true)}</div>
          </div>`
          )
          .join('')}
      </div>
      <div style="display:flex;flex-direction:column;gap:8px;">
        <div class="summary-line"><span>${esc(t('cart.subtotal'))}</span><span class="tabular-nums">${formatINR(totals.subtotalPaise, true)}</span></div>
        <div class="summary-line"><span>${esc(t('cart.shipping'))}</span><span class="tabular-nums ${totals.shippingPaise === 0 ? 'summary-free' : ''}">${totals.shippingPaise === 0 ? esc(t('cart.free')) : formatINR(totals.shippingPaise, true)}</span></div>
        <div class="summary-line total"><span>${esc(t('cart.total'))}</span><span class="tabular-nums">${formatINR(totals.totalPaise, true)}</span></div>
      </div>
      <div style="margin-top:14px;font-size:0.78rem;color:var(--ink-muted);line-height:1.5;">
        🔒 ${esc(t('checkout.razorpayBadge'))}<br>
        🛡️ ${esc(t('cart.serverNote'))}
      </div>`;
  }

  function loadRazorpayScript() {
    return new Promise((resolve, reject) => {
      if (window.Razorpay) return resolve(true);
      const script = document.createElement('script');
      script.src = 'https://checkout.razorpay.com/v1/checkout.js';
      script.onload = () => resolve(true);
      script.onerror = () => reject(new Error('Could not load Razorpay Checkout. Check your internet connection.'));
      document.head.appendChild(script);
    });
  }

  form.addEventListener('submit', async (e) => {
    e.preventDefault();
    clearError();
    const { getCartRaw, clearCart, formatINR } = window.RuprajStore;
    const { t, getLang } = window.RuprajI18n;

    const items = getCartRaw();
    if (items.length === 0) {
      showError(t('cart.emptyTitle'));
      return;
    }

    const fd = new FormData(form);
    const payload = {
      customer: {
        name: String(fd.get('name') || '').trim(),
        email: String(fd.get('email') || '').trim(),
        phone: String(fd.get('phone') || '').trim(),
        addressLine1: String(fd.get('addressLine1') || '').trim(),
        addressLine2: String(fd.get('addressLine2') || '').trim(),
        city: String(fd.get('city') || '').trim(),
        state: String(fd.get('state') || '').trim(),
        pincode: String(fd.get('pincode') || '').trim(),
        notes: String(fd.get('notes') || '').trim(),
      },
      // IMPORTANT: Only product id & quantity are sent — prices are ALWAYS recalculated on the server!
      items: items.map((it) => ({ id: it.id, quantity: it.quantity })),
      language: getLang(),
      acceptedPolicy: fd.get('acceptedPolicy') === 'on',
    };

    const origLabel = payBtn.textContent;
    payBtn.disabled = true;
    payBtn.textContent = t('checkout.processing');

    try {
      const resp = await fetch('/api/create-order', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload),
      });
      const data = await resp.json().catch(() => ({}));
      if (!resp.ok || !data?.ok) {
        throw new Error(data?.error || 'Could not create order. Please check details and try again.');
      }

      await loadRazorpayScript();

      const rzp = new window.Razorpay({
        key: data.razorpay_key_id,
        amount: data.amount_paise,
        currency: data.currency || 'INR',
        name: 'Rupraj Collection',
        description: `Order ${data.order_id} • Handmade Woolen Rangoli`,
        image: `${window.location.origin}/assets/images/icon-192.png`,
        order_id: data.razorpay_order_id,
        prefill: data.prefill,
        notes: { order_id: data.order_id },
        theme: { color: '#6E1423' },
        modal: {
          ondismiss: () => {
            payBtn.disabled = false;
            payBtn.textContent = origLabel;
            showError(`Payment cancelled. Your Order ID ${data.order_id} has not been charged.`);
          },
        },
        handler: async (response) => {
          payBtn.disabled = true;
          payBtn.textContent = t('checkout.verifying');
          try {
            const vResp = await fetch('/api/verify-payment', {
              method: 'POST',
              headers: { 'Content-Type': 'application/json' },
              body: JSON.stringify({
                order_id: data.order_id,
                razorpay_order_id: response.razorpay_order_id,
                razorpay_payment_id: response.razorpay_payment_id,
                razorpay_signature: response.razorpay_signature,
              }),
            });
            const vData = await vResp.json().catch(() => ({}));
            if (!vResp.ok || !vData?.ok) {
              throw new Error(
                vData?.error ||
                  `Payment received, but verification delayed. Please contact +91 9403164798 with Order ID ${data.order_id}.`
              );
            }

            clearCart();
            if (mainGrid) {
              mainGrid.hidden = true;
              mainGrid.style.display = 'none';
            }
            const pageHero = document.querySelector('.page-hero');
            if (pageHero) {
              pageHero.hidden = true;
              pageHero.style.display = 'none';
            }
            if (successBox) {
              successBox.hidden = false;
              successBox.style.display = 'block';
              const o = vData.order || {};
              const oidEl = document.getElementById('succ-order-id');
              const invEl = document.getElementById('succ-invoice-no');
              const totEl = document.getElementById('succ-total');
              const invBtn = document.getElementById('succ-invoice-btn');
              const trackBtn = document.getElementById('succ-track-btn');
              const payEl = document.getElementById('succ-payment-id');
              const itemsEl = document.getElementById('succ-items');
              const addrEl = document.getElementById('succ-address');
              if (oidEl) oidEl.textContent = vData.order_id;
              if (invEl) invEl.textContent = vData.invoice_no;
              if (totEl) totEl.textContent = formatINR(o.total_paise || 0, true);
              if (payEl) payEl.textContent = o.razorpay_payment_id || 'Verified';
              if (invBtn) invBtn.href = vData.invoice_url;
              if (trackBtn) trackBtn.href = '/track-order/';
              if (itemsEl && Array.isArray(o.items)) {
                const { esc } = window.RuprajStore;
                itemsEl.innerHTML = o.items
                  .map(
                    (it) =>
                      `<div style="display:flex;justify-content:space-between;gap:12px;padding:6px 0;font-size:0.9rem;border-bottom:1px dashed var(--border);"><span>${esc(it.name_en)} × ${Number(it.quantity)}</span><strong class="tabular-nums">${formatINR(it.line_total_paise, true)}</strong></div>`
                  )
                  .join('') +
                  `<div style="display:flex;justify-content:space-between;padding:6px 0;font-size:0.86rem;color:var(--ink-muted);"><span>Pan-India Delivery</span><span class="tabular-nums">${o.shipping_paise === 0 ? 'FREE' : formatINR(o.shipping_paise, true)}</span></div>`;
              }
              if (addrEl && o.customer_name) {
                addrEl.textContent = `${o.customer_name} • ${o.address_line1}${o.address_line2 ? ', ' + o.address_line2 : ''}, ${o.city}, ${o.state} – ${o.pincode} • +91 ${o.customer_phone}`;
              }
              window.scrollTo({ top: 0, behavior: 'smooth' });
            }
          } catch (vErr) {
            showError(vErr.message);
            payBtn.disabled = false;
            payBtn.textContent = origLabel;
          }
        },
      });

      rzp.on('payment.failed', (failResp) => {
        payBtn.disabled = false;
        payBtn.textContent = origLabel;
        const reason = failResp?.error?.description || 'Payment failed. Please try another method.';
        showError(`${reason} (Order ID: ${data.order_id})`);
      });

      rzp.open();
    } catch (err) {
      showError(err.message);
      payBtn.disabled = false;
      payBtn.textContent = origLabel;
    }
  });

  window.RuprajStore.onCartChange(renderSummary);
  window.RuprajStore.onStockChange(renderSummary);
  window.RuprajI18n.onChange(renderSummary);
  renderSummary();
})();
