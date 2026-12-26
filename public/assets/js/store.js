// Core Store Engine: Live Inventory Sync, Cart, Free Delivery Meter, Quick View, Toasts
(function () {
  const CART_KEY = 'rupraj_cart_v1';
  const FREE_THRESHOLD_PAISE = 99900; // ₹999
  const SHIPPING_CHARGE_PAISE = 9900; // ₹99

  function esc(str) {
    return String(str ?? '')
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;')
      .replace(/'/g, '&#39;');
  }

  function formatINR(rupeesOrPaise, isPaise = false) {
    const val = isPaise ? rupeesOrPaise / 100 : rupeesOrPaise;
    return new Intl.NumberFormat('en-IN', {
      style: 'currency',
      currency: 'INR',
      maximumFractionDigits: val % 1 === 0 ? 0 : 2,
    }).format(val);
  }

  const catalog = Array.isArray(window.RUPRAJ_CATALOG) ? window.RUPRAJ_CATALOG : [];
  const productMap = new Map(
    catalog.map((p) => [
      p.id,
      {
        ...p,
        liveStock: p.defaultStock,
        livePricePaise: p.pricePaise,
        liveLoaded: false,
      },
    ])
  );

  let shippingConfig = {
    freeThresholdPaise: FREE_THRESHOLD_PAISE,
    chargePaise: SHIPPING_CHARGE_PAISE,
  };

  let cart = loadCart();
  const stockListeners = new Set();
  const cartListeners = new Set();

  function loadCart() {
    try {
      const parsed = JSON.parse(localStorage.getItem(CART_KEY) || '[]');
      if (!Array.isArray(parsed)) return [];
      return parsed
        .filter((it) => it && typeof it.id === 'string' && Number.isInteger(it.quantity) && it.quantity > 0)
        .map((it) => ({ id: it.id, quantity: Math.min(20, it.quantity) }));
    } catch {
      return [];
    }
  }

  function saveCart() {
    try {
      localStorage.setItem(CART_KEY, JSON.stringify(cart));
    } catch {}
    cartListeners.forEach((fn) => {
      try { fn(cart); } catch {}
    });
    renderCartBadge();
    renderCartDrawer();
  }

  function getProduct(id) {
    return productMap.get(id) || null;
  }

  function getAllProducts() {
    return [...productMap.values()];
  }

  function getCartTotals() {
    let subtotalPaise = 0;
    let totalItems = 0;
    const detailed = [];

    for (const item of cart) {
      const p = productMap.get(item.id);
      if (!p) continue;
      const unitPaise = p.livePricePaise;
      const linePaise = unitPaise * item.quantity;
      subtotalPaise += linePaise;
      totalItems += item.quantity;
      detailed.push({
        id: p.id,
        product: p,
        quantity: item.quantity,
        unitPaise,
        linePaise,
      });
    }

    const freeThreshold = shippingConfig.freeThresholdPaise;
    const shippingPaise = subtotalPaise <= 0 ? 0 : subtotalPaise >= freeThreshold ? 0 : shippingConfig.chargePaise;
    const totalPaise = subtotalPaise + shippingPaise;
    const remainingForFreePaise = Math.max(0, freeThreshold - subtotalPaise);
    const freeProgressPct = Math.min(100, Math.round((subtotalPaise / freeThreshold) * 100));

    return {
      items: detailed,
      totalItems,
      subtotalPaise,
      shippingPaise,
      totalPaise,
      freeThresholdPaise: freeThreshold,
      remainingForFreePaise,
      freeUnlocked: subtotalPaise >= freeThreshold && subtotalPaise > 0,
      freeProgressPct,
    };
  }

  function toast(message) {
    let wrap = document.querySelector('.toast-container');
    if (!wrap) {
      wrap = document.createElement('div');
      wrap.className = 'toast-container';
      wrap.setAttribute('role', 'status');
      wrap.setAttribute('aria-live', 'polite');
      document.body.appendChild(wrap);
    }
    const el = document.createElement('div');
    el.className = 'toast';
    el.textContent = message;
    wrap.appendChild(el);
    setTimeout(() => {
      el.style.opacity = '0';
      el.style.transition = 'opacity 0.25s';
      setTimeout(() => el.remove(), 260);
    }, 2600);
  }

  function addToCart(id, qty = 1, openDrawerAfter = true) {
    const p = productMap.get(id);
    if (!p) return false;
    const t = window.RuprajI18n.t;
    if (p.liveStock <= 0) {
      toast(`${window.RuprajI18n.localized(p.name)} — ${t('card.outOfStock')}`);
      return false;
    }

    const existing = cart.find((it) => it.id === id);
    const nextQty = (existing ? existing.quantity : 0) + qty;
    if (nextQty > p.liveStock) {
      toast(t('card.onlyLeft', { n: p.liveStock }));
      if (existing) {
        existing.quantity = p.liveStock;
      } else {
        cart.push({ id, quantity: p.liveStock });
      }
    } else if (existing) {
      existing.quantity = nextQty;
    } else {
      cart.push({ id, quantity: Math.min(20, qty) });
    }

    saveCart();
    toast(`✓ ${t('card.added')} ${window.RuprajI18n.localized(p.name)}`);
    if (openDrawerAfter) openCartDrawer();
    return true;
  }

  function setCartQty(id, qty) {
    const p = productMap.get(id);
    if (!p) return;
    if (qty <= 0) {
      cart = cart.filter((it) => it.id !== id);
    } else {
      const capped = Math.min(qty, Math.max(0, p.liveStock), 20);
      const existing = cart.find((it) => it.id === id);
      if (existing) existing.quantity = capped;
      if (qty > p.liveStock && p.liveStock > 0) {
        toast(window.RuprajI18n.t('card.onlyLeft', { n: p.liveStock }));
      }
    }
    saveCart();
  }

  function removeFromCart(id) {
    cart = cart.filter((it) => it.id !== id);
    saveCart();
  }

  function clearCart() {
    cart = [];
    saveCart();
  }

  function renderCartBadge() {
    const { totalItems } = getCartTotals();
    document.querySelectorAll('[data-cart-count]').forEach((el) => {
      el.textContent = String(totalItems);
    });
  }

  function stockBadgeHtml(p) {
    const t = window.RuprajI18n.t;
    if (p.liveStock <= 0) return `<span class="badge badge-stock-out">${esc(t('card.outOfStock'))}</span>`;
    if (p.liveStock <= 2) return `<span class="badge badge-stock-low">${esc(t('card.onlyLeft', { n: p.liveStock }))}</span>`;
    return `<span class="badge badge-stock-ok">${esc(t('card.inStock', { n: p.liveStock }))}</span>`;
  }

  function updateDomStockBadges() {
    const t = window.RuprajI18n.t;
    document.querySelectorAll('[data-stock-for]').forEach((el) => {
      const id = el.getAttribute('data-stock-for');
      const p = productMap.get(id);
      if (!p) return;
      el.innerHTML = stockBadgeHtml(p);
    });
    document.querySelectorAll('[data-price-for]').forEach((el) => {
      const id = el.getAttribute('data-price-for');
      const p = productMap.get(id);
      if (!p) return;
      el.textContent = formatINR(p.livePricePaise, true);
    });
    document.querySelectorAll('[data-add-cart]').forEach((btn) => {
      const id = btn.getAttribute('data-add-cart');
      const p = productMap.get(id);
      if (!p) return;
      const isBuyNow = btn.hasAttribute('data-buy-now');
      if (p.liveStock <= 0) {
        btn.disabled = true;
        btn.textContent = t('card.outOfStock');
      } else {
        btn.disabled = false;
        btn.textContent = isBuyNow ? t('product.buyNow') : t('card.addToCart');
      }
    });
  }

  async function syncLiveStock() {
    try {
      const res = await fetch('/api/products', { headers: { Accept: 'application/json' } });
      if (!res.ok) return;
      const data = await res.json();
      if (!data?.ok || !Array.isArray(data.products)) return;
      if (data.shipping) {
        shippingConfig = {
          freeThresholdPaise: Number(data.shipping.free_threshold_paise) || FREE_THRESHOLD_PAISE,
          chargePaise: Number(data.shipping.charge_paise) || SHIPPING_CHARGE_PAISE,
        };
      }
      for (const lp of data.products) {
        const entry = productMap.get(lp.id);
        if (!entry) continue;
        entry.liveStock = Number(lp.stock);
        entry.livePricePaise = Number(lp.price_paise);
        entry.liveLoaded = true;
      }
      // Trim any cart items exceeding live stock
      let trimmed = false;
      cart = cart
        .map((it) => {
          const p = productMap.get(it.id);
          if (!p || p.liveStock <= 0) {
            trimmed = true;
            return null;
          }
          if (it.quantity > p.liveStock) {
            trimmed = true;
            return { id: it.id, quantity: p.liveStock };
          }
          return it;
        })
        .filter(Boolean);

      updateDomStockBadges();
      renderCartDrawer();
      renderCartBadge();
      if (trimmed) saveCart();
      stockListeners.forEach((fn) => {
        try { fn(getAllProducts()); } catch {}
      });
    } catch {
      // Static preview fallback: keeps default catalog prices/stock cleanly
    }
  }

  function renderCartDrawer() {
    const body = document.getElementById('cart-drawer-body');
    const foot = document.getElementById('cart-drawer-foot');
    const meter = document.getElementById('cart-drawer-meter');
    if (!body || !foot || !meter) return;

    const t = window.RuprajI18n.t;
    const loc = window.RuprajI18n.localized;
    const totals = getCartTotals();

    if (totals.items.length === 0) {
      meter.innerHTML = `<div class="ship-meter-text">${esc(t('cart.freeShipRemaining', { amount: formatINR(totals.freeThresholdPaise, true) }))}</div>
        <div class="ship-track"><div class="ship-fill" style="width:0%"></div></div>`;
      body.innerHTML = `<div style="text-align:center;padding:48px 16px;color:var(--ink-muted);">
        <div style="font-size:2.4rem;margin-bottom:10px;">🪷</div>
        <h3 style="font-family:var(--font-display);margin:0 0 6px;color:var(--maroon);">${esc(t('cart.emptyTitle'))}</h3>
        <p style="font-size:0.9rem;margin:0 0 18px;">${esc(t('cart.emptyDesc'))}</p>
        <a href="/shop/" class="btn btn-primary btn-sm">${esc(t('cart.continueShopping'))}</a>
      </div>`;
      foot.innerHTML = '';
      return;
    }

    meter.innerHTML = `
      <div class="ship-meter-text ${totals.freeUnlocked ? 'unlocked' : ''}">
        ${totals.freeUnlocked
          ? '🎉 ' + esc(t('cart.freeShipUnlock'))
          : '🚚 ' + esc(t('cart.freeShipRemaining', { amount: formatINR(totals.remainingForFreePaise, true) }))}
      </div>
      <div class="ship-track">
        <div class="ship-fill ${totals.freeUnlocked ? 'unlocked' : ''}" style="width:${totals.freeProgressPct}%"></div>
      </div>`;

    body.innerHTML = totals.items
      .map(
        (it) => `
      <div class="cart-item">
        <a class="cart-item-img" href="/product/${esc(it.product.slug)}/">
          <img src="${esc(it.product.thumb)}" alt="${esc(loc(it.product.name))}" loading="lazy">
        </a>
        <div>
          <a href="/product/${esc(it.product.slug)}/" class="cart-item-title">${esc(loc(it.product.name))}</a>
          <div class="cart-item-price tabular-nums">${formatINR(it.linePaise, true)}</div>
          <div class="cart-item-foot">
            <div class="cart-mini-qty">
              <button type="button" data-qty-dec="${esc(it.id)}" aria-label="Decrease quantity">−</button>
              <span class="tabular-nums">${it.quantity}</span>
              <button type="button" data-qty-inc="${esc(it.id)}" aria-label="Increase quantity">+</button>
            </div>
            <button type="button" class="cart-remove-btn" data-qty-remove="${esc(it.id)}">${esc(t('cart.remove'))}</button>
          </div>
        </div>
      </div>`
      )
      .join('');

    foot.innerHTML = `
      <div class="summary-line"><span>${esc(t('cart.subtotal'))}</span><span class="tabular-nums">${formatINR(totals.subtotalPaise, true)}</span></div>
      <div class="summary-line"><span>${esc(t('cart.shipping'))}</span><span class="tabular-nums ${totals.shippingPaise === 0 ? 'summary-free' : ''}">${totals.shippingPaise === 0 ? esc(t('cart.free')) : formatINR(totals.shippingPaise, true)}</span></div>
      <div class="summary-line total"><span>${esc(t('cart.total'))}</span><span class="tabular-nums">${formatINR(totals.totalPaise, true)}</span></div>
      <div style="font-size:0.76rem;color:var(--ink-light);text-align:center;">${esc(t('cart.estDelivery'))}</div>
      <a href="/checkout/" class="btn btn-primary btn-block">${esc(t('cart.checkoutBtn'))}</a>
      <a href="/cart/" class="btn btn-outline btn-sm btn-block">${esc(t('cart.viewCartBtn'))}</a>
    `;
  }

  function openCartDrawer() {
    renderCartDrawer();
    document.getElementById('cart-backdrop')?.classList.add('open');
    document.getElementById('cart-drawer')?.classList.add('open');
    document.body.style.overflow = 'hidden';
  }

  function closeCartDrawer() {
    document.getElementById('cart-backdrop')?.classList.remove('open');
    document.getElementById('cart-drawer')?.classList.remove('open');
    document.body.style.overflow = '';
  }

  function openQuickView(id) {
    const p = productMap.get(id);
    const modal = document.getElementById('quickview-modal');
    const content = document.getElementById('quickview-content');
    if (!p || !modal || !content) return;
    const t = window.RuprajI18n.t;
    const loc = window.RuprajI18n.localized;
    const unitLabel = t(`card.${p.unit}`);

    content.innerHTML = `
      <div style="display:grid;grid-template-columns:1fr 1fr;gap:24px;align-items:center;" class="qv-grid">
        <div style="background:var(--bg-soft);border-radius:14px;padding:12px;display:flex;align-items:center;justify-content:center;max-height:420px;overflow:hidden;">
          <img src="${esc(p.image)}" alt="${esc(loc(p.name))}" style="max-height:390px;width:auto;object-fit:contain;border-radius:8px;">
        </div>
        <div>
          <div style="margin-bottom:8px;">${stockBadgeHtml(p)}</div>
          <h3 style="font-family:var(--font-display);font-size:1.5rem;margin:0 0 8px;color:var(--maroon);">${esc(loc(p.name))}</h3>
          <div style="font-size:1.45rem;font-weight:800;color:var(--ink);margin-bottom:10px;" class="tabular-nums">${formatINR(p.livePricePaise, true)} <span style="font-size:0.85rem;font-weight:500;color:var(--ink-muted);">/ ${esc(unitLabel)}</span></div>
          <p style="font-size:0.92rem;color:var(--ink-muted);margin:0 0 14px;">${esc(loc(p.description))}</p>
          <div style="font-size:0.84rem;color:var(--ink);background:var(--surface);border:1px solid var(--border);border-radius:8px;padding:10px 12px;margin-bottom:16px;">
            <strong>${esc(t('product.size'))}:</strong> ${esc(loc(p.size))}<br>
            <strong>${esc(t('product.delivery'))}:</strong> ${esc(t('product.deliveryVal'))}
          </div>
          <div style="display:flex;gap:10px;flex-wrap:wrap;">
            <button type="button" class="btn btn-primary" ${p.liveStock <= 0 ? 'disabled' : ''} data-add-cart="${esc(p.id)}" data-close-qv="1">${p.liveStock <= 0 ? esc(t('card.outOfStock')) : esc(t('card.addToCart'))}</button>
            <a href="/product/${esc(p.slug)}/" class="btn btn-outline">${esc(t('card.viewDetails'))}</a>
          </div>
        </div>
      </div>`;
    modal.classList.add('open');
  }

  function renderFullCartPage() {
    const wrap = document.getElementById('cart-page-content');
    if (!wrap) return;
    const t = window.RuprajI18n.t;
    const loc = window.RuprajI18n.localized;
    const totals = getCartTotals();

    if (totals.items.length === 0) {
      wrap.innerHTML = `<div class="card-panel" style="text-align:center;padding:56px 24px;">
        <div style="font-size:3rem;margin-bottom:12px;">🪷</div>
        <h2 style="margin-bottom:8px;">${esc(t('cart.emptyTitle'))}</h2>
        <p style="color:var(--ink-muted);margin:0 auto 24px;max-width:440px;">${esc(t('cart.emptyDesc'))}</p>
        <a href="/shop/" class="btn btn-primary btn-lg">${esc(t('cart.continueShopping'))}</a>
      </div>`;
      return;
    }

    wrap.innerHTML = `
      <div class="two-col-layout">
        <div class="card-panel">
          <div class="ship-meter" style="margin:-28px -28px 22px;border-radius:22px 22px 0 0;">
            <div class="ship-meter-text ${totals.freeUnlocked ? 'unlocked' : ''}">
              ${totals.freeUnlocked
                ? '🎉 ' + esc(t('cart.freeShipUnlock'))
                : '🚚 ' + esc(t('cart.freeShipRemaining', { amount: formatINR(totals.remainingForFreePaise, true) }))}
            </div>
            <div class="ship-track"><div class="ship-fill ${totals.freeUnlocked ? 'unlocked' : ''}" style="width:${totals.freeProgressPct}%"></div></div>
          </div>
          <div style="display:flex;flex-direction:column;gap:14px;">
            ${totals.items
              .map(
                (it) => `
              <div class="cart-item" style="grid-template-columns:96px 1fr;padding:14px;">
                <a class="cart-item-img" style="width:96px;height:108px;" href="/product/${esc(it.product.slug)}/">
                  <img src="${esc(it.product.thumb)}" alt="${esc(loc(it.product.name))}">
                </a>
                <div>
                  <a href="/product/${esc(it.product.slug)}/" class="cart-item-title" style="font-size:1.02rem;font-family:var(--font-display);">${esc(loc(it.product.name))}</a>
                  <div style="font-size:0.8rem;color:var(--ink-light);margin-bottom:4px;">${esc(loc(it.product.size))} • ${formatINR(it.unitPaise, true)} / ${esc(t(`card.${it.product.unit}`))}</div>
                  <div class="cart-item-price tabular-nums" style="font-size:1.05rem;">${formatINR(it.linePaise, true)}</div>
                  <div class="cart-item-foot">
                    <div class="cart-mini-qty">
                      <button type="button" data-qty-dec="${esc(it.id)}">−</button>
                      <span class="tabular-nums">${it.quantity}</span>
                      <button type="button" data-qty-inc="${esc(it.id)}">+</button>
                    </div>
                    <button type="button" class="cart-remove-btn" data-qty-remove="${esc(it.id)}">${esc(t('cart.remove'))}</button>
                  </div>
                </div>
              </div>`
              )
              .join('')}
          </div>
        </div>
        <div class="card-panel sticky-summary">
          <h2>${esc(t('checkout.summaryTitle'))}</h2>
          <div style="display:flex;flex-direction:column;gap:10px;margin-bottom:18px;">
            <div class="summary-line"><span>${esc(t('cart.subtotal'))}</span><span class="tabular-nums">${formatINR(totals.subtotalPaise, true)}</span></div>
            <div class="summary-line"><span>${esc(t('cart.shipping'))}</span><span class="tabular-nums ${totals.shippingPaise === 0 ? 'summary-free' : ''}">${totals.shippingPaise === 0 ? esc(t('cart.free')) : formatINR(totals.shippingPaise, true)}</span></div>
            <div class="summary-line total"><span>${esc(t('cart.total'))}</span><span class="tabular-nums">${formatINR(totals.totalPaise, true)}</span></div>
          </div>
          <p style="font-size:0.82rem;color:var(--ink-muted);margin:0 0 16px;">${esc(t('cart.estDelivery'))}<br>${esc(t('cart.serverNote'))}</p>
          <a href="/checkout/" class="btn btn-primary btn-lg btn-block">${esc(t('cart.checkoutBtn'))}</a>
          <a href="/shop/" class="btn btn-outline btn-sm btn-block" style="margin-top:10px;">${esc(t('cart.continueShopping'))}</a>
        </div>
      </div>`;
  }

  window.RuprajStore = {
    esc,
    formatINR,
    getProduct,
    getAllProducts,
    getCartTotals,
    addToCart,
    setCartQty,
    removeFromCart,
    clearCart,
    openCartDrawer,
    closeCartDrawer,
    openQuickView,
    stockBadgeHtml,
    syncLiveStock,
    toast,
    onStockChange: (fn) => stockListeners.add(fn),
    onCartChange: (fn) => cartListeners.add(fn),
    getCartRaw: () => cart.map((it) => ({ ...it })),
  };

  function bindGlobal() {
    renderCartBadge();
    renderCartDrawer();
    renderFullCartPage();
    updateDomStockBadges();

    // Header scroll shadow
    const header = document.querySelector('.site-header');
    if (header) {
      window.addEventListener('scroll', () => header.classList.toggle('scrolled', window.scrollY > 12), { passive: true });
    }

    // Delegated clicks
    document.addEventListener('click', (e) => {
      const addBtn = e.target.closest('[data-add-cart]');
      if (addBtn) {
        e.preventDefault();
        const id = addBtn.getAttribute('data-add-cart');
        const qtyInput = document.getElementById('pdp-qty-val');
        const qty = addBtn.hasAttribute('data-use-pdp-qty') && qtyInput ? Number(qtyInput.textContent) || 1 : 1;
        const closeQv = addBtn.hasAttribute('data-close-qv');
        if (closeQv) document.getElementById('quickview-modal')?.classList.remove('open');
        const added = addToCart(id, qty, !addBtn.hasAttribute('data-buy-now'));
        if (addBtn.hasAttribute('data-buy-now') && added) {
          window.location.href = '/checkout/';
        }
        return;
      }

      const qvBtn = e.target.closest('[data-quick-view]');
      if (qvBtn) {
        e.preventDefault();
        openQuickView(qvBtn.getAttribute('data-quick-view'));
        return;
      }

      const dec = e.target.closest('[data-qty-dec]');
      if (dec) {
        const id = dec.getAttribute('data-qty-dec');
        const item = cart.find((x) => x.id === id);
        if (item) setCartQty(id, item.quantity - 1);
        return;
      }

      const inc = e.target.closest('[data-qty-inc]');
      if (inc) {
        const id = inc.getAttribute('data-qty-inc');
        const item = cart.find((x) => x.id === id);
        if (item) setCartQty(id, item.quantity + 1);
        return;
      }

      const rem = e.target.closest('[data-qty-remove]');
      if (rem) {
        removeFromCart(rem.getAttribute('data-qty-remove'));
        return;
      }

      if (e.target.closest('[data-open-cart]')) {
        e.preventDefault();
        openCartDrawer();
        return;
      }
      if (e.target.closest('[data-close-cart]') || e.target.id === 'cart-backdrop') {
        closeCartDrawer();
        return;
      }
      if (e.target.closest('[data-open-menu]')) {
        const nav = document.getElementById('mobile-nav');
        if (nav) { nav.classList.add('open'); nav.setAttribute('aria-hidden', 'false'); }
        return;
      }
      if (e.target.closest('[data-close-menu]') || e.target.id === 'mobile-nav') {
        const nav = document.getElementById('mobile-nav');
        if (nav) { nav.classList.remove('open'); nav.setAttribute('aria-hidden', 'true'); }
        return;
      }
      if (e.target.closest('[data-close-modal]') || e.target.classList.contains('modal-backdrop')) {
        e.target.closest('.modal-backdrop')?.classList.remove('open');
      }
    });

    document.addEventListener('keydown', (e) => {
      if (e.key === 'Escape') {
        closeCartDrawer();
        document.querySelectorAll('.modal-backdrop.open').forEach((m) => m.classList.remove('open'));
        const nav = document.getElementById('mobile-nav');
        if (nav) { nav.classList.remove('open'); nav.setAttribute('aria-hidden', 'true'); }
      }
    });

    window.RuprajI18n.onChange(() => {
      updateDomStockBadges();
      renderCartDrawer();
      renderFullCartPage();
    });
    cartListeners.add(renderFullCartPage);

    syncLiveStock();
  }

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', bindGlobal);
  } else {
    bindGlobal();
  }
})();
