// Instant EN / HI / MR Language Engine for Rupraj Collection
(function () {
  const STORAGE_KEY = 'rupraj_lang';
  const VALID = ['en', 'hi', 'mr'];

  function detectInitialLang() {
    try {
      const urlLang = new URLSearchParams(window.location.search).get('lang');
      if (VALID.includes(urlLang)) return urlLang;
      const saved = localStorage.getItem(STORAGE_KEY);
      if (VALID.includes(saved)) return saved;
    } catch {}
    return 'en';
  }

  let currentLang = detectInitialLang();
  const dict = window.RUPRAJ_I18N || { en: {} };
  const listeners = new Set();

  function t(key, vars = {}) {
    const langMap = dict[currentLang] || dict.en || {};
    let val = langMap[key];
    if (val === undefined) val = (dict.en && dict.en[key]) || key;
    return String(val).replace(/\{(\w+)\}/g, (_, k) => (vars[k] !== undefined ? String(vars[k]) : `{${k}}`));
  }

  function applyDom(lang) {
    document.documentElement.lang = lang;
    // Toggle active pill buttons
    document.querySelectorAll('[data-lang-btn]').forEach((btn) => {
      const active = btn.getAttribute('data-lang-btn') === lang;
      btn.classList.toggle('active', active);
      btn.setAttribute('aria-pressed', active ? 'true' : 'false');
    });

    // Simple text bindings
    document.querySelectorAll('[data-i18n]').forEach((el) => {
      const key = el.getAttribute('data-i18n');
      const translated = t(key);
      if (translated !== key) el.textContent = translated;
    });

    // Placeholder bindings
    document.querySelectorAll('[data-i18n-placeholder]').forEach((el) => {
      const key = el.getAttribute('data-i18n-placeholder');
      const translated = t(key);
      if (translated !== key) el.setAttribute('placeholder', translated);
    });

    // Inline multi-language content blocks (used for rich policy/about/FAQ pages)
    document.querySelectorAll('[data-lang-content]').forEach((el) => {
      const show = el.getAttribute('data-lang-content') === lang;
      el.hidden = !show;
    });

    // Localized product/data nodes with data-en / data-hi / data-mr
    document.querySelectorAll('[data-en]').forEach((el) => {
      const val = el.getAttribute(`data-${lang}`) || el.getAttribute('data-en');
      if (val !== null) el.textContent = val;
    });
  }

  function setLang(lang) {
    if (!VALID.includes(lang)) return;
    currentLang = lang;
    try {
      localStorage.setItem(STORAGE_KEY, lang);
    } catch {}
    applyDom(lang);
    listeners.forEach((fn) => {
      try { fn(lang); } catch {}
    });
  }

  function getLang() {
    return currentLang;
  }

  function localized(obj) {
    if (!obj) return '';
    if (typeof obj === 'string') return obj;
    return obj[currentLang] || obj.en || '';
  }

  function onChange(fn) {
    listeners.add(fn);
    return () => listeners.delete(fn);
  }

  window.RuprajI18n = { t, setLang, getLang, localized, onChange, applyDom };

  function init() {
    applyDom(currentLang);
    document.addEventListener('click', (e) => {
      const btn = e.target.closest('[data-lang-btn]');
      if (!btn) return;
      setLang(btn.getAttribute('data-lang-btn'));
    });
  }

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', init);
  } else {
    init();
  }
})();
