// Product Detail Page Interactions: Qty Limiter, Image Lightbox, Live Stock
(function () {
  const root = document.querySelector('[data-pdp-id]');
  if (!root) return;

  const productId = root.getAttribute('data-pdp-id');
  const qtyVal = document.getElementById('pdp-qty-val');
  const decBtn = document.getElementById('pdp-qty-dec');
  const incBtn = document.getElementById('pdp-qty-inc');
  const gallery = document.getElementById('pdp-gallery');
  const lightbox = document.getElementById('lightbox-modal');
  const lightboxImg = document.getElementById('lightbox-img');

  let qty = 1;

  function syncQtyBounds() {
    const p = window.RuprajStore.getProduct(productId);
    const max = Math.max(1, Math.min(20, p ? p.liveStock : 1));
    if (qty > max) qty = max;
    if (qtyVal) qtyVal.textContent = String(qty);
    const buyNow = document.querySelector('[data-buy-now]');
    if (buyNow && p) {
      buyNow.disabled = p.liveStock <= 0;
    }
  }

  decBtn?.addEventListener('click', () => {
    qty = Math.max(1, qty - 1);
    syncQtyBounds();
  });

  incBtn?.addEventListener('click', () => {
    const p = window.RuprajStore.getProduct(productId);
    const max = Math.max(1, Math.min(20, p ? p.liveStock : 1));
    if (qty < max) {
      qty += 1;
      syncQtyBounds();
    } else if (p && p.liveStock > 0) {
      window.RuprajStore.toast(window.RuprajI18n.t('card.onlyLeft', { n: p.liveStock }));
    }
  });

  gallery?.addEventListener('click', () => {
    const img = gallery.querySelector('img');
    if (img && lightbox && lightboxImg) {
      lightboxImg.src = img.currentSrc || img.src;
      lightboxImg.alt = img.alt;
      lightbox.classList.add('open');
    }
  });

  window.RuprajStore.onStockChange(syncQtyBounds);
  syncQtyBounds();
})();
