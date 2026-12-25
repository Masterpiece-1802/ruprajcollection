// Shop Catalog Filter, Search, Sort & Live Stock Rendering
(function () {
  const grid = document.getElementById('shop-product-grid');
  if (!grid) return;

  const searchInput = document.getElementById('shop-search');
  const sortSelect = document.getElementById('shop-sort');
  const inStockToggle = document.getElementById('shop-instock');
  const countEl = document.getElementById('shop-count');
  const pills = [...document.querySelectorAll('[data-cat-filter]')];

  const params = new URLSearchParams(window.location.search);
  let activeCategory = params.get('category') || 'all';
  let activeOccasion = params.get('occasion') || '';
  let searchQuery = params.get('q') || '';
  if (searchInput && searchQuery) searchInput.value = searchQuery;

  function renderCard(p) {
    const { esc, formatINR, stockBadgeHtml } = window.RuprajStore;
    const { t, localized } = window.RuprajI18n;
    const badgeHtml = p.badge
      ? `<span class="badge badge-${esc(p.badge)}">${esc(t(`badge.${p.badge}`))}</span>`
      : '<span></span>';

    return `
      <article class="product-card" data-product-id="${esc(p.id)}">
        <div class="product-media">
          <a href="/product/${esc(p.slug)}/" style="display:flex;align-items:center;justify-content:center;width:100%;height:100%;">
            <img src="${esc(p.thumb)}" srcset="${esc(p.thumb)} 540w, ${esc(p.image)} 900w" sizes="(max-width:780px) 46vw, 270px" width="${p.thumbWidth}" height="${p.thumbHeight}" alt="${esc(localized(p.name))}" loading="lazy" decoding="async">
          </a>
          <div class="badge-stack">${badgeHtml}<span data-stock-for="${esc(p.id)}">${stockBadgeHtml(p)}</span></div>
          <button type="button" class="quick-view-btn" data-quick-view="${esc(p.id)}">${esc(t('card.quickView'))}</button>
        </div>
        <div class="product-body">
          <div class="product-meta">
            <span>${esc(t(`cat.${p.category}`))}</span>
            <span>${esc(p.sku)}</span>
          </div>
          <h3 class="product-title"><a href="/product/${esc(p.slug)}/">${esc(localized(p.name))}</a></h3>
          <div class="product-price-row">
            <span class="product-price" data-price-for="${esc(p.id)}">${formatINR(p.livePricePaise, true)}</span>
            <span class="product-unit">/ ${esc(t(`card.${p.unit}`))}</span>
          </div>
          <div class="product-actions">
            <button type="button" class="btn btn-primary" data-add-cart="${esc(p.id)}" ${p.liveStock <= 0 ? 'disabled' : ''}>
              ${p.liveStock <= 0 ? esc(t('card.outOfStock')) : esc(t('card.addToCart'))}
            </button>
          </div>
        </div>
      </article>`;
  }

  function render() {
    const all = window.RuprajStore.getAllProducts();
    const q = (searchInput?.value || '').trim().toLowerCase();
    const sortVal = sortSelect?.value || 'featured';
    const onlyInStock = Boolean(inStockToggle?.checked);

    let filtered = all.filter((p) => {
      if (activeCategory !== 'all' && p.category !== activeCategory) return false;
      if (activeOccasion && !(p.occasions || []).includes(activeOccasion)) return false;
      if (onlyInStock && p.liveStock <= 0) return false;
      if (q) {
        const hay = [
          p.name.en, p.name.hi, p.name.mr,
          p.description.en, p.description.hi, p.description.mr,
          p.color.en, p.size.en, p.sku, p.category,
        ].join(' ').toLowerCase();
        if (!hay.includes(q)) return false;
      }
      return true;
    });

    if (sortVal === 'priceAsc') filtered.sort((a, b) => a.livePricePaise - b.livePricePaise);
    else if (sortVal === 'priceDesc') filtered.sort((a, b) => b.livePricePaise - a.livePricePaise);
    else if (sortVal === 'nameAsc') filtered.sort((a, b) => a.name.en.localeCompare(b.name.en));
    else filtered.sort((a, b) => (b.featured ? 1 : 0) - (a.featured ? 1 : 0) || a.sortOrder - b.sortOrder);

    pills.forEach((pill) => {
      pill.classList.toggle('active', pill.getAttribute('data-cat-filter') === activeCategory);
    });

    const { t } = window.RuprajI18n;
    if (countEl) {
      countEl.textContent = `${t('shop.showing')} ${filtered.length} ${t('shop.of')} ${all.length} ${t('shop.designs')}`;
    }

    if (filtered.length === 0) {
      grid.innerHTML = `<div style="grid-column:1/-1;text-align:center;padding:56px 20px;background:var(--surface);border:1px solid var(--border);border-radius:16px;">
        <p style="font-size:1.05rem;color:var(--ink-muted);margin:0 0 16px;">${window.RuprajStore.esc(t('shop.noResults'))}</p>
        <button type="button" class="btn btn-outline btn-sm" id="clear-filters-btn">${window.RuprajStore.esc(t('shop.clearFilters'))}</button>
      </div>`;
      document.getElementById('clear-filters-btn')?.addEventListener('click', () => {
        activeCategory = 'all';
        activeOccasion = '';
        if (searchInput) searchInput.value = '';
        if (inStockToggle) inStockToggle.checked = false;
        history.replaceState(null, '', '/shop/');
        render();
      });
      return;
    }

    grid.innerHTML = filtered.map(renderCard).join('');
  }

  pills.forEach((pill) => {
    pill.addEventListener('click', () => {
      activeCategory = pill.getAttribute('data-cat-filter');
      activeOccasion = '';
      const nextUrl = activeCategory === 'all' ? '/shop/' : `/shop/?category=${encodeURIComponent(activeCategory)}`;
      history.replaceState(null, '', nextUrl);
      render();
    });
  });

  searchInput?.addEventListener('input', render);
  sortSelect?.addEventListener('change', render);
  inStockToggle?.addEventListener('change', render);

  window.RuprajStore.onStockChange(render);
  window.RuprajI18n.onChange(render);
  render();
})();
