import fs from 'node:fs';
import path from 'node:path';
import crypto from 'node:crypto';
import { fileURLToPath } from 'node:url';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const DIST = path.join(ROOT, 'dist');
const PUBLIC = path.join(ROOT, 'public');
const SITE_URL = 'https://ruprajcollection.pages.dev';
const PHONE = '+91 9403164798';
const WA_NUMBER = '919403164798';
const EMAIL = 'ruprajcollection@gmail.com';
const INSTAGRAM_URL = 'https://www.instagram.com/rupraj_collection/';
const FACEBOOK_URL = 'https://www.facebook.com/share/1AGU9yJCvZ/';
const GSC_VERIFICATION = '8_uQ7Pi_OAypumXM6rm_ms_ERyrbg-UYGT64_58kcyQ';
const ADDRESS = 'Aakar Elite, Near Ved Mandir, Tidke Colony, Nashik - 422002, Maharashtra, India';
const TODAY = new Date().toISOString().slice(0, 10);

function smartTruncate(text, maxLen = 155) {
  const clean = String(text ?? '').replace(/\s+/g, ' ').trim();
  if (clean.length <= maxLen) return clean;
  const cut = clean.slice(0, maxLen - 1);
  const lastSpace = cut.lastIndexOf(' ');
  return (lastSpace > maxLen * 0.6 ? cut.slice(0, lastSpace) : cut).replace(/[.,;:\-–—]+$/, '') + '…';
}

function breadcrumbJsonLd(items) {
  return {
    '@context': 'https://schema.org',
    '@type': 'BreadcrumbList',
    itemListElement: items.map(([name, relPath], idx) => ({
      '@type': 'ListItem',
      position: idx + 1,
      name,
      item: `${SITE_URL}${relPath}`,
    })),
  };
}

const products = JSON.parse(fs.readFileSync(path.join(ROOT, 'data/products.json'), 'utf8'));
const i18n = JSON.parse(fs.readFileSync(path.join(ROOT, 'data/i18n.json'), 'utf8'));

// Short build hash for cache-busting CSS/JS cleanly (hashes data, CSS, and all JS files)
const jsDir = path.join(PUBLIC, 'assets/js');
const jsHash = crypto.createHash('sha1');
for (const f of fs.readdirSync(jsDir).filter((n) => n.endsWith('.js')).sort()) {
  jsHash.update(f).update(fs.readFileSync(path.join(jsDir, f), 'utf8'));
}
const ver = crypto
  .createHash('sha1')
  .update(JSON.stringify(products))
  .update(JSON.stringify(i18n))
  .update(fs.readFileSync(path.join(PUBLIC, 'assets/css/styles.css'), 'utf8'))
  .update(jsHash.digest('hex'))
  .digest('hex')
  .slice(0, 8);

const esc = (s) =>
  String(s ?? '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');

const formatINR = (num) =>
  new Intl.NumberFormat('en-IN', { style: 'currency', currency: 'INR', maximumFractionDigits: 0 }).format(num);

function writeFile(relPath, content) {
  const full = path.join(DIST, relPath);
  fs.mkdirSync(path.dirname(full), { recursive: true });
  fs.writeFileSync(full, content, 'utf8');
}

function copyDir(src, dest) {
  fs.mkdirSync(dest, { recursive: true });
  for (const entry of fs.readdirSync(src, { withFileTypes: true })) {
    const s = path.join(src, entry.name);
    const d = path.join(dest, entry.name);
    if (entry.isDirectory()) copyDir(s, d);
    else fs.copyFileSync(s, d);
  }
}

// Ornamental fine-line Rangoli Mandala SVG
function mandalaSvg(className = '') {
  const petals = [];
  for (let i = 0; i < 12; i++) {
    const deg = i * 30;
    petals.push(
      `<ellipse cx="200" cy="70" rx="22" ry="52" transform="rotate(${deg} 200 200)" fill="none" stroke="currentColor" stroke-width="2"/>`,
      `<circle cx="200" cy="24" r="6" transform="rotate(${deg} 200 200)" fill="currentColor"/>`,
      `<path d="M200 120 Q222 155 200 185 Q178 155 200 120Z" transform="rotate(${deg + 15} 200 200)" fill="none" stroke="currentColor" stroke-width="1.6"/>`
    );
  }
  return `<svg class="${className}" viewBox="0 0 400 400" xmlns="http://www.w3.org/2000/svg" aria-hidden="true">
    <circle cx="200" cy="200" r="188" fill="none" stroke="currentColor" stroke-width="1.8" stroke-dasharray="6 6"/>
    <circle cx="200" cy="200" r="154" fill="none" stroke="currentColor" stroke-width="2"/>
    <circle cx="200" cy="200" r="88" fill="none" stroke="currentColor" stroke-width="1.8"/>
    <circle cx="200" cy="200" r="36" fill="none" stroke="currentColor" stroke-width="2.2"/>
    <circle cx="200" cy="200" r="12" fill="currentColor"/>
    ${petals.join('')}
  </svg>`;
}

const ICONS = {
  cart: `<svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><circle cx="9" cy="21" r="1"/><circle cx="20" cy="21" r="1"/><path d="M1 1h4l2.68 13.39a2 2 0 0 0 2 1.61h9.72a2 2 0 0 0 2-1.61L23 6H6"/></svg>`,
  menu: `<svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round"><line x1="3" y1="6" x2="21" y2="6"/><line x1="3" y1="12" x2="21" y2="12"/><line x1="3" y1="18" x2="21" y2="18"/></svg>`,
  search: `<svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"><circle cx="11" cy="11" r="8"/><line x1="21" y1="21" x2="16.65" y2="16.65"/></svg>`,
  check: `<svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round"><polyline points="20 6 9 17 4 12"/></svg>`,
  sparkle: `<svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9"><path d="M12 2l2.4 7.2L22 12l-7.6 2.8L12 22l-2.4-7.2L2 12l7.6-2.8z"/></svg>`,
  drop: `<svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9"><path d="M12 2.69l5.66 5.66a8 8 0 1 1-11.31 0z"/></svg>`,
  heart: `<svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9"><path d="M20.84 4.61a5.5 5.5 0 0 0-7.78 0L12 5.67l-1.06-1.06a5.5 5.5 0 0 0-7.78 7.78l1.06 1.06L12 21.23l7.78-7.78 1.06-1.06a5.5 5.5 0 0 0 0-7.78z"/></svg>`,
  truck: `<svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9"><rect x="1" y="3" width="15" height="13"/><polygon points="16 8 20 8 23 11 23 16 16 16 16 8"/><circle cx="5.5" cy="18.5" r="2.5"/><circle cx="18.5" cy="18.5" r="2.5"/></svg>`,
  wa: `<svg width="20" height="20" viewBox="0 0 24 24" fill="currentColor"><path d="M12.04 2C6.58 2 2.13 6.45 2.13 11.91c0 1.75.46 3.45 1.32 4.95L2 22l5.25-1.38c1.45.79 3.08 1.21 4.79 1.21 5.46 0 9.91-4.45 9.91-9.91S17.5 2 12.04 2zm5.8 14.12c-.24.68-1.42 1.31-1.95 1.39-.5.08-1.13.11-1.82-.11-.42-.13-.96-.31-1.65-.61-2.9-1.25-4.79-4.18-4.94-4.38-.14-.19-1.18-1.57-1.18-3s.75-2.13 1.02-2.42c.27-.29.59-.36.79-.36h.57c.18 0 .43-.07.67.51.24.59.82 2.02.89 2.17.07.14.12.31.02.5-.1.19-.14.31-.29.48-.14.17-.3.38-.43.51-.14.14-.29.29-.12.57.17.29.75 1.24 1.61 2.01 1.11.99 2.04 1.3 2.33 1.44.29.14.46.12.63-.07.17-.19.72-.84.91-1.13.19-.29.38-.24.65-.14.27.1 1.68.79 1.97.94.29.14.48.21.55.34.07.12.07.72-.17 1.4z"/></svg>`,
  instagram: `<svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><rect x="2" y="2" width="20" height="20" rx="5" ry="5"/><path d="M16 11.37A4 4 0 1 1 12.63 8 4 4 0 0 1 16 11.37z"/><line x1="17.5" y1="6.5" x2="17.51" y2="6.5"/></svg>`,
  facebook: `<svg width="18" height="18" viewBox="0 0 24 24" fill="currentColor"><path d="M18 2h-3a5 5 0 0 0-5 5v3H7v4h3v8h4v-8h3l1-4h-4V7a1 1 0 0 1 1-1h3z"/></svg>`,
};

const CATEGORIES = [
  { key: 'lakshmi-pavle', repSlug: 'lakshmi-pavle-red-yellow' },
  { key: 'chaurang', repSlug: 'swastik-chaurang-cover-crimson-gold' },
  { key: 'puja-decor', repSlug: 'complete-chaurang-u-shape-combo' },
  { key: 'grand-centerpiece', repSlug: 'royal-multicolor-mandala-4ft' },
  { key: 'floral', repSlug: 'pink-lotus-sunrise-arc-rangoli' },
  { key: 'corner-diya', repSlug: 'lotus-base-diya-pair' },
  { key: 'runners', repSlug: 'umbra-patti-floral-runner-36x8' },
];

function orgJsonLd() {
  return {
    '@context': 'https://schema.org',
    '@graph': [
      {
        '@type': 'Store',
        '@id': `${SITE_URL}/#store`,
        name: 'Rupraj Collection',
        alternateName: 'Woolen Rangoli by Rupali',
        url: `${SITE_URL}/`,
        image: `${SITE_URL}/assets/images/og-image.jpg`,
        logo: `${SITE_URL}/assets/images/icon-512.png`,
        description:
          'Handmade, washable, and reusable woolen rangolis crafted by Rupali Raju Shirsath in Nashik, Maharashtra. Pan-India shipping with free delivery on ₹999+.',
        telephone: '+91-9403164798',
        email: EMAIL,
        priceRange: '₹100 - ₹2000',
        currenciesAccepted: 'INR',
        paymentAccepted: 'UPI, Credit Card, Debit Card, Net Banking, Wallets',
        areaServed: { '@type': 'Country', name: 'India' },
        openingHoursSpecification: [
          {
            '@type': 'OpeningHoursSpecification',
            dayOfWeek: ['Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday'],
            opens: '10:00',
            closes: '19:00',
          },
        ],
        contactPoint: {
          '@type': 'ContactPoint',
          telephone: '+91-9403164798',
          email: EMAIL,
          contactType: 'customer service',
          areaServed: 'IN',
          availableLanguage: ['English', 'Hindi', 'Marathi'],
        },
        address: {
          '@type': 'PostalAddress',
          streetAddress: 'Aakar Elite, Near Ved Mandir, Tidke Colony',
          addressLocality: 'Nashik',
          addressRegion: 'Maharashtra',
          postalCode: '422002',
          addressCountry: 'IN',
        },
        founder: { '@type': 'Person', name: 'Rupali Raju Shirsath' },
        sameAs: [INSTAGRAM_URL, FACEBOOK_URL],
      },
      {
        '@type': 'WebSite',
        '@id': `${SITE_URL}/#website`,
        url: `${SITE_URL}/`,
        name: 'Rupraj Collection',
        publisher: { '@id': `${SITE_URL}/#store` },
        inLanguage: ['en-IN', 'hi-IN', 'mr-IN'],
        potentialAction: {
          '@type': 'SearchAction',
          target: `${SITE_URL}/shop/?q={search_term_string}`,
          'query-input': 'required name=search_term_string',
        },
      },
    ],
  };
}

function renderLayout({
  title,
  description,
  canonicalPath,
  ogImage = `${SITE_URL}/assets/images/og-image.jpg`,
  ogImageWidth = 1200,
  ogImageHeight = 630,
  ogImageAlt = 'Rupraj Collection — Handmade Woolen Rangoli by Rupali',
  ogType = 'website',
  noindex = false,
  activeNav = '',
  jsonLd = null,
  bodyHtml = '',
  extraScripts = [],
}) {
  const canonicalUrl = `${SITE_URL}${canonicalPath}`;
  const schemas = [orgJsonLd(), ...(Array.isArray(jsonLd) ? jsonLd : jsonLd ? [jsonLd] : [])];
  const schemaTags = schemas
    .map((s) => `<script type="application/ld+json">${JSON.stringify(s)}</script>`)
    .join('\n  ');

  const navLinks = [
    { href: '/', key: 'nav.home', id: 'home', label: 'Home' },
    { href: '/shop/', key: 'nav.shop', id: 'shop', label: 'Shop' },
    { href: '/about/', key: 'nav.about', id: 'about', label: 'Our Story' },
    { href: '/faq/', key: 'nav.faq', id: 'faq', label: 'FAQ' },
    { href: '/track-order/', key: 'nav.track', id: 'track', label: 'Track Order' },
    { href: '/contact/', key: 'nav.contact', id: 'contact', label: 'Contact' },
  ];

  const ann = [
    'announcement.1', 'announcement.2', 'announcement.3', 'announcement.4',
    'announcement.1', 'announcement.2', 'announcement.3', 'announcement.4',
  ]
    .map(
      (k) => `<span class="announcement-item"><span class="announcement-dot">✦</span><span data-i18n="${k}">${esc(i18n.en[k])}</span></span>`
    )
    .join('');

  return `<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="UTF-8">
  <meta name="viewport" content="width=device-width, initial-scale=1.0">
  <title>${esc(title)}</title>
  <meta name="description" content="${esc(description)}">
  <meta name="author" content="Rupraj Collection — Rupali Raju Shirsath">
  <meta name="geo.region" content="IN-MH">
  <meta name="geo.placename" content="Nashik">
  <meta name="robots" content="${noindex ? 'noindex, nofollow' : 'index, follow, max-image-preview:large'}">
  ${!noindex ? `<meta name="google-site-verification" content="${GSC_VERIFICATION}">` : ''}
  <link rel="canonical" href="${esc(canonicalUrl)}">
  <link rel="icon" type="image/svg+xml" href="/favicon.svg">
  <link rel="apple-touch-icon" sizes="180x180" href="/assets/images/apple-touch-icon.png">
  <link rel="manifest" href="/site.webmanifest">
  <meta name="theme-color" content="#6E1423">

  <meta property="og:site_name" content="Rupraj Collection">
  <meta property="og:type" content="${esc(ogType)}">
  <meta property="og:title" content="${esc(title)}">
  <meta property="og:description" content="${esc(description)}">
  <meta property="og:url" content="${esc(canonicalUrl)}">
  <meta property="og:image" content="${esc(ogImage)}">
  <meta property="og:image:width" content="${ogImageWidth}">
  <meta property="og:image:height" content="${ogImageHeight}">
  <meta property="og:image:alt" content="${esc(ogImageAlt)}">
  <meta property="og:locale" content="en_IN">
  <meta property="og:locale:alternate" content="hi_IN">
  <meta property="og:locale:alternate" content="mr_IN">
  <meta name="twitter:card" content="summary_large_image">
  <meta name="twitter:title" content="${esc(title)}">
  <meta name="twitter:description" content="${esc(description)}">
  <meta name="twitter:image" content="${esc(ogImage)}">
  <meta name="twitter:image:alt" content="${esc(ogImageAlt)}">

  <link rel="preconnect" href="https://fonts.googleapis.com">
  <link rel="preconnect" href="https://fonts.gstatic.com" crossorigin>
  <link href="https://fonts.googleapis.com/css2?family=Fraunces:opsz,wght@9..144,500;9..144,600;9..144,700&family=Noto+Sans+Devanagari:wght@400;500;600;700&family=Noto+Serif+Devanagari:wght@500;600;700&family=Plus+Jakarta+Sans:wght@400;500;600;700;800&display=swap" rel="stylesheet">
  <link rel="stylesheet" href="/assets/css/styles.css?v=${ver}">
  ${schemaTags}
</head>
<body>
  <a href="#main-content" class="skip-link">Skip to main content</a>

  <div class="announcement-bar" role="region" aria-label="Store announcements">
    <div class="announcement-track">${ann}</div>
  </div>

  <header class="site-header">
    <div class="container header-inner">
      <a href="/" class="brand" aria-label="Rupraj Collection Home">
        <img src="/favicon.svg" alt="" class="brand-mark" width="40" height="40">
        <span class="brand-text">
          <span class="brand-name" data-i18n="meta.siteName">Rupraj Collection</span>
          <span class="brand-sub" data-i18n="meta.tagline">Handmade Woolen Rangoli by Rupali</span>
        </span>
      </a>

      <nav class="main-nav" aria-label="Primary navigation">
        ${navLinks
          .map(
            (l) => `<a href="${l.href}" class="${activeNav === l.id ? 'active' : ''}" data-i18n="${l.key}">${l.label}</a>`
          )
          .join('')}
      </nav>

      <div class="header-actions">
        <div class="lang-toggle" role="group" aria-label="Language switcher">
          <button type="button" class="lang-btn active" data-lang-btn="en" aria-pressed="true">EN</button>
          <button type="button" class="lang-btn" data-lang-btn="hi" aria-pressed="false">हिं</button>
          <button type="button" class="lang-btn" data-lang-btn="mr" aria-pressed="false">म</button>
        </div>

        <button type="button" class="cart-trigger" data-open-cart aria-label="Open cart">
          ${ICONS.cart}
          <span class="label" data-i18n="nav.cart">Cart</span>
          <span class="cart-badge tabular-nums" data-cart-count>0</span>
        </button>

        <button type="button" class="mobile-menu-btn" data-open-menu aria-label="Open menu">
          ${ICONS.menu}
        </button>
      </div>
    </div>
  </header>

  <div class="mobile-nav" id="mobile-nav" aria-hidden="true">
    <div class="mobile-nav-panel">
      <div style="display:flex;justify-content:space-between;align-items:center;">
        <strong style="font-family:var(--font-display);font-size:1.25rem;color:var(--maroon);">Rupraj Collection</strong>
        <button type="button" class="icon-close" data-close-menu aria-label="Close menu">×</button>
      </div>
      <div class="mobile-nav-links">
        ${navLinks
          .map(
            (l) => `<a href="${l.href}" class="${activeNav === l.id ? 'active' : ''}" data-i18n="${l.key}">${l.label}</a>`
          )
          .join('')}
        <a href="/refund-cancellation-policy/" data-i18n="footer.refund">Returns & Refunds</a>
        <a href="/shipping-policy/" data-i18n="footer.shipping">Shipping Policy</a>
      </div>
      <div style="margin-top:auto;font-size:0.84rem;color:var(--ink-muted);">
        <a href="https://wa.me/${WA_NUMBER}" target="_blank" rel="noopener noreferrer" class="btn btn-whatsapp btn-block">${ICONS.wa} WhatsApp Us</a>
      </div>
    </div>
  </div>

  <main id="main-content">
    ${bodyHtml}
  </main>

  <footer class="site-footer">
    <div class="container">
      <div class="footer-grid">
        <div>
          <h2 class="footer-brand" data-i18n="meta.siteName">Rupraj Collection</h2>
          <p class="footer-about" data-i18n="footer.about">${esc(i18n.en['footer.about'])}</p>
          <a href="https://wa.me/${WA_NUMBER}?text=${encodeURIComponent('Namaste Rupali! I would like to inquire about woolen rangolis from ruprajcollection.pages.dev.')}" target="_blank" rel="noopener noreferrer" class="btn btn-whatsapp btn-sm">
            ${ICONS.wa} <span>${PHONE}</span>
          </a>
          <div class="social-row">
            <a href="${INSTAGRAM_URL}" target="_blank" rel="noopener noreferrer" class="social-link" aria-label="Instagram @rupraj_collection">${ICONS.instagram}<span>@rupraj_collection</span></a>
            <a href="${FACEBOOK_URL}" target="_blank" rel="noopener noreferrer" class="social-link" aria-label="Facebook Rupraj Collection By Rupali">${ICONS.facebook}<span>Facebook</span></a>
          </div>
        </div>

        <div>
          <h3 class="footer-heading" data-i18n="footer.shopCol">Collection</h3>
          <ul class="footer-links">
            <li><a href="/shop/" data-i18n="cat.all">All Designs</a></li>
            <li><a href="/shop/?category=lakshmi-pavle" data-i18n="cat.lakshmi-pavle">Lakshmi Pavle</a></li>
            <li><a href="/shop/?category=chaurang" data-i18n="cat.chaurang">Chaurang Covers</a></li>
            <li><a href="/shop/?category=puja-decor" data-i18n="cat.puja-decor">Puja & Thali Decor</a></li>
            <li><a href="/shop/?category=grand-centerpiece" data-i18n="cat.grand-centerpiece">Grand Centerpieces</a></li>
            <li><a href="/shop/?category=runners" data-i18n="cat.runners">Umbra Patti Runners</a></li>
          </ul>
        </div>

        <div>
          <h3 class="footer-heading" data-i18n="footer.helpCol">Policies & Help</h3>
          <ul class="footer-links">
            <li><a href="/shipping-policy/" data-i18n="footer.shipping">Shipping & Delivery Policy</a></li>
            <li><a href="/refund-cancellation-policy/" data-i18n="footer.refund">Returns, Refunds & Cancellation</a></li>
            <li><a href="/privacy-policy/" data-i18n="footer.privacy">Privacy Policy</a></li>
            <li><a href="/terms-and-conditions/" data-i18n="footer.terms">Terms & Conditions</a></li>
            <li><a href="/faq/" data-i18n="nav.faq">FAQ</a></li>
            <li><a href="/track-order/" data-i18n="nav.track">Track Order</a></li>
            <li><a href="/contact/" data-i18n="nav.contact">Contact</a></li>
          </ul>
        </div>

        <div>
          <h3 class="footer-heading" data-i18n="footer.contactCol">Visit / Contact</h3>
          <address class="footer-address">
            <strong>Rupali Raju Shirsath</strong><br>
            Aakar Elite, Near Ved Mandir,<br>
            Tidke Colony, Nashik – 422002,<br>
            Maharashtra, India<br><br>
            <a href="tel:+919403164798" style="color:var(--gold-bright);font-weight:700;">${PHONE}</a><br>
            <a href="mailto:${EMAIL}">${EMAIL}</a>
          </address>
        </div>
      </div>

      <div class="footer-bottom">
        <p style="margin:0;">© ${new Date().getFullYear()} <span data-i18n="meta.siteName">Rupraj Collection</span>. <span data-i18n="footer.rights">All rights reserved.</span></p>
        <p style="margin:0;" class="footer-credit">
          <span data-i18n="footer.developedBy">Developed with</span> <span class="heart" aria-label="love">♥</span> <span data-i18n="footer.by">by</span> <a href="https://rupraj.co.in" target="_blank" rel="noopener noreferrer">Rupraj</a>
        </p>
      </div>
    </div>
  </footer>

  <!-- Slide-over Cart Drawer -->
  <div class="drawer-backdrop" id="cart-backdrop"></div>
  <aside class="cart-drawer" id="cart-drawer" role="dialog" aria-modal="true" aria-label="Shopping cart">
    <div class="drawer-head">
      <h2 data-i18n="cart.title">Your Cart</h2>
      <button type="button" class="icon-close" data-close-cart aria-label="Close cart">×</button>
    </div>
    <div class="ship-meter" id="cart-drawer-meter"></div>
    <div class="drawer-body" id="cart-drawer-body"></div>
    <div class="drawer-foot" id="cart-drawer-foot"></div>
  </aside>

  <!-- Quick View Modal -->
  <div class="modal-backdrop" id="quickview-modal" role="dialog" aria-modal="true" aria-label="Product quick view">
    <div class="modal-card">
      <button type="button" class="icon-close modal-close" data-close-modal aria-label="Close modal">×</button>
      <div id="quickview-content"></div>
    </div>
  </div>

  <!-- Lightbox Modal -->
  <div class="modal-backdrop" id="lightbox-modal" role="dialog" aria-modal="true" aria-label="Zoomed product photo">
    <button type="button" class="icon-close modal-close" data-close-modal aria-label="Close zoom">×</button>
    <img id="lightbox-img" class="lightbox-img" src="" alt="">
  </div>

  <a class="wa-float" href="https://wa.me/${WA_NUMBER}?text=${encodeURIComponent('Namaste Rupraj Collection! I have a question about woolen rangoli.')}" target="_blank" rel="noopener noreferrer" aria-label="Chat on WhatsApp">
    ${ICONS.wa}
    <span data-i18n="whatsapp.floating">Chat on WhatsApp</span>
  </a>

  <script src="/assets/js/data-bundle.js?v=${ver}"></script>
  <script src="/assets/js/i18n.js?v=${ver}"></script>
  <script src="/assets/js/store.js?v=${ver}"></script>
  ${extraScripts.map((s) => `<script src="${s}?v=${ver}" defer></script>`).join('\n  ')}
</body>
</html>`;
}

function productCardHtml(p, idx = -1) {
  const badgeHtml = p.badge
    ? `<span class="badge badge-${p.badge}" data-i18n="badge.${p.badge}">${esc(i18n.en[`badge.${p.badge}`])}</span>`
    : '<span></span>';
  const stockText = p.defaultStock <= 2 ? `Only ${p.defaultStock} left` : `${p.defaultStock} in stock`;
  const stockCls = p.defaultStock <= 2 ? 'badge-stock-low' : 'badge-stock-ok';
  const imgLoading = idx >= 0 && idx < 4 ? 'loading="eager"' : 'loading="lazy"';
  const imgPriority = idx >= 0 && idx < 2 ? ' fetchpriority="high"' : '';

  return `<article class="product-card" data-product-id="${esc(p.id)}">
    <div class="product-media">
      <a href="/product/${esc(p.slug)}/" style="display:flex;align-items:center;justify-content:center;width:100%;height:100%;">
        <img src="${esc(p.thumb)}" srcset="${esc(p.thumb)} 540w, ${esc(p.image)} 900w" sizes="(max-width:780px) 46vw, 270px" width="${p.thumbWidth}" height="${p.thumbHeight}" alt="${esc(p.name.en)}" ${imgLoading}${imgPriority} decoding="async">
      </a>
      <div class="badge-stack">${badgeHtml}<span data-stock-for="${esc(p.id)}"><span class="badge ${stockCls}">${stockText}</span></span></div>
      <button type="button" class="quick-view-btn" data-quick-view="${esc(p.id)}" data-i18n="card.quickView">Quick View</button>
    </div>
    <div class="product-body">
      <div class="product-meta">
        <span data-i18n="cat.${esc(p.category)}">${esc(i18n.en[`cat.${p.category}`])}</span>
        <span>${esc(p.sku)}</span>
      </div>
      <h3 class="product-title"><a href="/product/${esc(p.slug)}/" data-en="${esc(p.name.en)}" data-hi="${esc(p.name.hi)}" data-mr="${esc(p.name.mr)}">${esc(p.name.en)}</a></h3>
      <div class="product-price-row">
        <span class="product-price" data-price-for="${esc(p.id)}">${formatINR(p.price)}</span>
        <span class="product-unit">/ <span data-i18n="card.${esc(p.unit)}">${esc(i18n.en[`card.${p.unit}`])}</span></span>
      </div>
      <div class="product-actions">
        <button type="button" class="btn btn-primary" data-add-cart="${esc(p.id)}" data-i18n="card.addToCart">Add to Cart</button>
      </div>
    </div>
  </article>`;
}

// =========================================================================
// CLEAN & COPY STATIC ASSETS
// =========================================================================
fs.rmSync(DIST, { recursive: true, force: true });
copyDir(PUBLIC, DIST);

// Bundle i18n + catalog into one fast cached JS file
writeFile(
  'assets/js/data-bundle.js',
  `window.RUPRAJ_I18N=${JSON.stringify(i18n)};\nwindow.RUPRAJ_CATALOG=${JSON.stringify(products)};\n`
);

// =========================================================================
// 1. HOME PAGE (/)
// =========================================================================
function signatureCardHtml(p) {
  const stockText = p.defaultStock <= 2 ? `Only ${p.defaultStock} left` : `${p.defaultStock} in stock`;
  const stockCls = p.defaultStock <= 2 ? 'badge-stock-low' : 'badge-stock-ok';
  return `<article class="signature-card" data-product-id="${esc(p.id)}">
    <div class="signature-media">
      <a href="/product/${esc(p.slug)}/" style="display:flex;align-items:center;justify-content:center;width:100%;height:100%;">
        <img src="${esc(p.image)}" srcset="${esc(p.thumb)} 540w, ${esc(p.image)} 900w" sizes="(max-width:780px) 92vw, 380px" width="${p.width}" height="${p.height}" alt="${esc(p.name.en)}" loading="lazy" decoding="async">
      </a>
      <div class="badge-stack">
        <span class="badge badge-artisan" data-i18n="badge.artisan">${esc(i18n.en['badge.artisan'])}</span>
        <span data-stock-for="${esc(p.id)}"><span class="badge ${stockCls}">${stockText}</span></span>
      </div>
    </div>
    <div class="signature-body">
      <h3 class="signature-title"><a href="/product/${esc(p.slug)}/" data-en="${esc(p.name.en)}" data-hi="${esc(p.name.hi)}" data-mr="${esc(p.name.mr)}">${esc(p.name.en)}</a></h3>
      <p class="signature-desc" data-en="${esc(p.description.en)}" data-hi="${esc(p.description.hi)}" data-mr="${esc(p.description.mr)}">${esc(p.description.en)}</p>
      <div class="signature-price-row">
        <div>
          <span class="product-price" style="font-size:1.38rem;" data-price-for="${esc(p.id)}">${formatINR(p.price)}</span>
          <span class="product-unit">/ <span data-i18n="card.${esc(p.unit)}">${esc(i18n.en[`card.${p.unit}`])}</span></span>
        </div>
        <span class="pdp-free-ship" data-i18n="cart.free">FREE Delivery</span>
      </div>
      <div class="signature-actions">
        <button type="button" class="btn btn-primary" data-add-cart="${esc(p.id)}" data-i18n="card.addToCart">Add to Cart</button>
        <a href="/product/${esc(p.slug)}/" class="btn btn-outline" data-i18n="card.viewDetails">View Details</a>
      </div>
    </div>
  </article>`;
}

const featured = products.filter((p) => p.featured).slice(0, 12);
const bySlug = (slug) => products.find((p) => p.slug === slug);
const p49 = bySlug('royal-multicolor-mandala-4ft');
const p48 = bySlug('complete-chaurang-u-shape-combo');
const p21 = bySlug('peacock-suswagatam-welcome-mat');

const homeBody = `
<section class="hero">
  ${mandalaSvg('hero-mandala-bg')}
  ${mandalaSvg('hero-mandala-bg-left')}
  <div class="container hero-compact">
    <div class="hero-eyebrow" data-i18n="hero.eyebrow">${esc(i18n.en['hero.eyebrow'])}</div>
    <h1 class="hero-title" data-i18n="hero.title">${esc(i18n.en['hero.title'])}</h1>
    <p class="hero-subtitle" data-i18n="hero.subtitle">${esc(i18n.en['hero.subtitle'])}</p>
    <div class="hero-cta-row">
      <a href="/shop/" class="btn btn-gold btn-lg" data-i18n="hero.ctaPrimary">${esc(i18n.en['hero.ctaPrimary'])}</a>
      <a href="/shop/?category=chaurang" class="btn btn-light btn-lg" data-i18n="hero.ctaSecondary">${esc(i18n.en['hero.ctaSecondary'])}</a>
    </div>
    <div class="hero-pills">
      <span class="hero-pill">${ICONS.check} <span data-i18n="hero.pill1">Washable & Reusable</span></span>
      <span class="hero-pill">${ICONS.check} <span data-i18n="hero.pill2">Free Delivery ₹999+</span></span>
      <span class="hero-pill">${ICONS.check} <span data-i18n="hero.pill3">15–20 Days Delivery</span></span>
    </div>
  </div>
</section>

<section class="section section-tight" style="padding-top:42px;">
  <div class="container">
    <div class="section-head" style="margin-bottom:26px;">
      <div>
        <div class="eyebrow" data-i18n="sec.featured.eyebrow">Signature Pieces</div>
        <h2 class="section-title" data-i18n="sec.featured.title">Most Loved by Families</h2>
        <p class="section-sub" data-i18n="sec.featured.sub">${esc(i18n.en['sec.featured.sub'])}</p>
      </div>
      <a href="/shop/" class="btn btn-primary" data-i18n="sec.featured.viewAll">View Full Collection</a>
    </div>

    <div class="product-grid">
      ${featured.map((p, i) => productCardHtml(p, i)).join('')}
    </div>
  </div>
</section>

<section class="trust-strip">
  <div class="container trust-grid">
    <div class="trust-card"><div class="trust-icon">${ICONS.drop}</div><div><h3 data-i18n="trust.washable.title">Washable & Durable</h3><p data-i18n="trust.washable.desc">${esc(i18n.en['trust.washable.desc'])}</p></div></div>
    <div class="trust-card"><div class="trust-icon">${ICONS.sparkle}</div><div><h3 data-i18n="trust.reusable.title">Zero Mess, Reusable</h3><p data-i18n="trust.reusable.desc">${esc(i18n.en['trust.reusable.desc'])}</p></div></div>
    <div class="trust-card"><div class="trust-icon">${ICONS.heart}</div><div><h3 data-i18n="trust.handmade.title">100% Handmade</h3><p data-i18n="trust.handmade.desc">${esc(i18n.en['trust.handmade.desc'])}</p></div></div>
    <div class="trust-card"><div class="trust-icon">${ICONS.truck}</div><div><h3 data-i18n="trust.shipping.title">Pan-India Safe Packing</h3><p data-i18n="trust.shipping.desc">${esc(i18n.en['trust.shipping.desc'])}</p></div></div>
  </div>
</section>

<section class="section section-soft">
  <div class="container">
    <div class="section-head-center">
      <div class="eyebrow" data-i18n="sec.signature.eyebrow">${esc(i18n.en['sec.signature.eyebrow'])}</div>
      <h2 class="section-title" data-i18n="sec.signature.title">${esc(i18n.en['sec.signature.title'])}</h2>
      <p class="section-sub" data-i18n="sec.signature.sub">${esc(i18n.en['sec.signature.sub'])}</p>
    </div>
    <div class="signature-grid">
      ${[p49, p48, p21].map(signatureCardHtml).join('')}
    </div>
  </div>
</section>

<section class="section">
  <div class="container">
    <div class="section-head">
      <div>
        <div class="eyebrow" data-i18n="sec.categories.eyebrow">Curated Collections</div>
        <h2 class="section-title" data-i18n="sec.categories.title">Shop by Style</h2>
        <p class="section-sub" data-i18n="sec.categories.sub">${esc(i18n.en['sec.categories.sub'])}</p>
      </div>
      <a href="/shop/" class="btn btn-outline" data-i18n="sec.featured.viewAll">View Full Collection</a>
    </div>

    <div class="cat-grid">
      ${CATEGORIES.map((c) => {
        const rep = bySlug(c.repSlug);
        const count = products.filter((x) => x.category === c.key).length;
        return `<a href="/shop/?category=${c.key}" class="cat-card">
          <div class="cat-media"><img src="${rep.thumb}" alt="${esc(i18n.en[`cat.${c.key}`])}" loading="lazy" width="${rep.thumbWidth}" height="${rep.thumbHeight}"></div>
          <div class="cat-info"><h3 data-i18n="cat.${c.key}">${esc(i18n.en[`cat.${c.key}`])}</h3><span class="cat-count tabular-nums">${count}</span></div>
        </a>`;
      }).join('')}
      <a href="/shop/" class="cat-card" style="background:linear-gradient(135deg,var(--maroon) 0%,var(--maroon-dark) 100%);color:#fffaf0;border-color:var(--gold);justify-content:center;align-items:center;text-align:center;padding:28px;">
        <div style="font-size:2.2rem;margin-bottom:8px;">✦</div>
        <h3 style="font-family:var(--font-display);font-size:1.35rem;margin:0 0 6px;color:var(--gold-bright);" data-i18n="cat.all">All Designs</h3>
        <span style="font-size:0.9rem;color:#f0dfd1;">51 handmade pieces →</span>
      </a>
    </div>
  </div>
</section>

<section class="section">
  <div class="container">
    <div class="section-head-center">
      <div class="eyebrow" data-i18n="sec.occasions.eyebrow">Every Shubh Prasang</div>
      <h2 class="section-title" data-i18n="sec.occasions.title">Made for Your Celebrations</h2>
      <div class="rangoli-divider">❖</div>
    </div>
    <div class="occ-grid">
      <a href="/shop/?occasion=diwali" class="occ-card"><div class="occ-num">01</div><h3 data-i18n="occ.diwali.title">Diwali & Ganeshotsav</h3><p data-i18n="occ.diwali.desc">${esc(i18n.en['occ.diwali.desc'])}</p></a>
      <a href="/shop/?occasion=puja" class="occ-card"><div class="occ-num">02</div><h3 data-i18n="occ.puja.title">Puja & Chaurang</h3><p data-i18n="occ.puja.desc">${esc(i18n.en['occ.puja.desc'])}</p></a>
      <a href="/shop/?occasion=welcome" class="occ-card"><div class="occ-num">03</div><h3 data-i18n="occ.welcome.title">Welcome & Doorways</h3><p data-i18n="occ.welcome.desc">${esc(i18n.en['occ.welcome.desc'])}</p></a>
      <a href="/shop/?occasion=gift" class="occ-card"><div class="occ-num">04</div><h3 data-i18n="occ.gift.title">Gifting & Housewarming</h3><p data-i18n="occ.gift.desc">${esc(i18n.en['occ.gift.desc'])}</p></a>
    </div>
  </div>
</section>

<section class="section section-soft">
  <div class="container">
    <div class="section-head-center">
      <div class="eyebrow" data-i18n="sec.care.eyebrow">Why Woolen Rangoli?</div>
      <h2 class="section-title" data-i18n="sec.care.title">Beauty Without the Daily Hassle</h2>
    </div>
    <div class="care-grid">
      <div class="care-card"><div class="care-badge">1</div><h3 data-i18n="care.1.title">${esc(i18n.en['care.1.title'])}</h3><p data-i18n="care.1.desc">${esc(i18n.en['care.1.desc'])}</p></div>
      <div class="care-card"><div class="care-badge">2</div><h3 data-i18n="care.2.title">${esc(i18n.en['care.2.title'])}</h3><p data-i18n="care.2.desc">${esc(i18n.en['care.2.desc'])}</p></div>
      <div class="care-card"><div class="care-badge">3</div><h3 data-i18n="care.3.title">${esc(i18n.en['care.3.title'])}</h3><p data-i18n="care.3.desc">${esc(i18n.en['care.3.desc'])}</p></div>
      <div class="care-card"><div class="care-badge">4</div><h3 data-i18n="care.4.title">${esc(i18n.en['care.4.title'])}</h3><p data-i18n="care.4.desc">${esc(i18n.en['care.4.desc'])}</p></div>
    </div>
  </div>
</section>

<section class="section-tight">
  <div class="container">
    <div class="proof-callout">
      <div>
        <div class="eyebrow" data-i18n="sec.proof.eyebrow">${esc(i18n.en['sec.proof.eyebrow'])}</div>
        <h3 data-i18n="sec.proof.title">${esc(i18n.en['sec.proof.title'])}</h3>
        <p data-i18n="sec.proof.desc">${esc(i18n.en['sec.proof.desc'])}</p>
      </div>
      <a href="/refund-cancellation-policy/" class="btn btn-outline" data-i18n="sec.proof.cta">Read Refund Policy</a>
    </div>
  </div>
</section>

<section class="section-tight">
  <div class="container">
    <div class="banner-box">
      <div>
        <div class="eyebrow" style="color:var(--gold-bright);" data-i18n="sec.banner.eyebrow">${esc(i18n.en['sec.banner.eyebrow'])}</div>
        <h2 data-i18n="sec.banner.title">${esc(i18n.en['sec.banner.title'])}</h2>
        <p data-i18n="sec.banner.desc">${esc(i18n.en['sec.banner.desc'])}</p>
      </div>
      <div class="banner-actions">
        <a href="https://wa.me/${WA_NUMBER}?text=${encodeURIComponent('Namaste! I want to inquire about custom/bulk woolen rangoli orders.')}" target="_blank" rel="noopener noreferrer" class="btn btn-whatsapp btn-lg" data-i18n="sec.banner.cta">Inquire on WhatsApp</a>
        <a href="/contact/" class="btn btn-light btn-lg" data-i18n="sec.banner.cta2">Send Custom Request</a>
      </div>
    </div>
  </div>
</section>
`;

writeFile(
  'index.html',
  renderLayout({
    title: 'Rupraj Collection — Handmade Woolen Rangoli by Rupali | Shop Online India',
    description:
      'Shop 51 handcrafted, washable & reusable woolen rangolis from Nashik. Lakshmi Pavle, Swastik Chaurang covers, Umbra Patti runners & 4-ft mandalas. Free delivery on ₹999+.',
    canonicalPath: '/',
    activeNav: 'home',
    bodyHtml: homeBody,
  })
);

// =========================================================================
// 2. SHOP PAGE (/shop/)
// =========================================================================
const shopBody = `
<section class="page-hero">
  <div class="container">
    <nav class="breadcrumb" aria-label="Breadcrumb"><a href="/" data-i18n="nav.home">Home</a> › <span data-i18n="nav.shop">Shop</span></nav>
    <h1 class="page-title" data-i18n="shop.title">${esc(i18n.en['shop.title'])}</h1>
    <p class="page-subtitle" data-i18n="shop.subtitle">${esc(i18n.en['shop.subtitle'])}</p>
  </div>
</section>
<section class="section-tight">
  <div class="container">
    <div class="shop-controls">
      <div class="shop-toolbar">
        <div class="search-wrap">
          ${ICONS.search}
          <input type="search" id="shop-search" class="search-input" placeholder="${esc(i18n.en['shop.searchPlaceholder'])}" data-i18n-placeholder="shop.searchPlaceholder" aria-label="Search rangoli designs">
        </div>
        <label class="stock-check">
          <input type="checkbox" id="shop-instock">
          <span data-i18n="shop.inStockOnly">In Stock Only</span>
        </label>
        <select id="shop-sort" class="select-input" aria-label="Sort products">
          <option value="featured" data-i18n="shop.sort.featured">Featured</option>
          <option value="priceAsc" data-i18n="shop.sort.priceAsc">Price: Low to High</option>
          <option value="priceDesc" data-i18n="shop.sort.priceDesc">Price: High to Low</option>
          <option value="nameAsc" data-i18n="shop.sort.nameAsc">Name: A–Z</option>
        </select>
      </div>
      <div class="filter-pills" role="group" aria-label="Filter by category">
        <button type="button" class="filter-pill active" data-cat-filter="all" data-i18n="cat.all">All Designs</button>
        ${CATEGORIES.map(
          (c) => `<button type="button" class="filter-pill" data-cat-filter="${c.key}" data-i18n="cat.${c.key}">${esc(i18n.en[`cat.${c.key}`])}</button>`
        ).join('')}
      </div>
    </div>
    <div class="shop-meta-bar">
      <span id="shop-count">Showing ${products.length} of ${products.length} designs</span>
      <span data-i18n="product.shippingVal">${esc(i18n.en['product.shippingVal'])}</span>
    </div>
    <div class="product-grid" id="shop-product-grid">
      ${products.map(productCardHtml).join('')}
    </div>
  </div>
</section>
`;

const shopSchema = {
  '@context': 'https://schema.org',
  '@type': 'CollectionPage',
  name: 'All 51 Handmade Woolen Rangolis — Rupraj Collection',
  url: `${SITE_URL}/shop/`,
  description: 'Full catalog of 51 handmade washable woolen rangolis crafted in Nashik, Maharashtra.',
  mainEntity: {
    '@type': 'ItemList',
    numberOfItems: products.length,
    itemListElement: products.map((p, i) => ({
      '@type': 'ListItem',
      position: i + 1,
      url: `${SITE_URL}/product/${p.slug}/`,
      name: p.name.en,
      image: `${SITE_URL}${p.image}`,
    })),
  },
};

writeFile(
  'shop/index.html',
  renderLayout({
    title: 'Shop All 51 Handmade Woolen Rangolis | Rupraj Collection',
    description:
      'Browse our full collection of handmade washable woolen rangolis—Lakshmi Pavle, Swastik Chaurang covers, lotus mats, diya pairs, umbra patti runners & grand mandalas.',
    canonicalPath: '/shop/',
    activeNav: 'shop',
    jsonLd: [shopSchema, breadcrumbJsonLd([['Home', '/'], ['Shop', '/shop/']])],
    bodyHtml: shopBody,
    extraScripts: ['/assets/js/shop.js'],
  })
);

// =========================================================================
// 3. PRODUCT DETAIL PAGES (/product/<slug>/) × 51
// =========================================================================
for (const p of products) {
  // Smart related suggestions: pair Chaurang cover with U-shape surround, etc.
  let related = products.filter((x) => x.id !== p.id && x.category === p.category).slice(0, 2);
  const complementary = products.filter(
    (x) =>
      x.id !== p.id &&
      !related.some((r) => r.id === x.id) &&
      ((p.category === 'chaurang' && x.category === 'puja-decor') ||
        (p.category === 'puja-decor' && x.category === 'chaurang') ||
        x.featured)
  );
  related = [...related, ...complementary].slice(0, 4);

  const productSchema = {
    '@context': 'https://schema.org',
    '@type': 'Product',
    name: p.name.en,
    description: p.description.en,
    sku: p.sku,
    image: [`${SITE_URL}${p.image}`],
    brand: { '@type': 'Brand', name: 'Rupraj Collection' },
    material: 'Woolen Yarn',
    category: i18n.en[`cat.${p.category}`],
    offers: {
      '@type': 'Offer',
      url: `${SITE_URL}/product/${p.slug}/`,
      priceCurrency: 'INR',
      price: String(p.price),
      priceValidUntil: '2027-12-31',
      availability: p.defaultStock > 0 ? 'https://schema.org/InStock' : 'https://schema.org/OutOfStock',
      itemCondition: 'https://schema.org/NewCondition',
      shippingDetails: {
        '@type': 'OfferShippingDetails',
        shippingRate: { '@type': 'MonetaryAmount', value: p.price >= 999 ? '0' : '99', currency: 'INR' },
        shippingDestination: { '@type': 'DefinedRegion', addressCountry: 'IN' },
        deliveryTime: {
          '@type': 'ShippingDeliveryTime',
          handlingTime: { '@type': 'QuantitativeValue', minValue: 5, maxValue: 10, unitCode: 'DAY' },
          transitTime: { '@type': 'QuantitativeValue', minValue: 10, maxValue: 10, unitCode: 'DAY' },
        },
      },
      hasMerchantReturnPolicy: {
        '@type': 'MerchantReturnPolicy',
        applicableCountry: 'IN',
        returnPolicyCategory: 'https://schema.org/MerchantReturnFiniteReturnWindow',
        merchantReturnDays: 2,
        returnMethod: 'https://schema.org/ReturnByMail',
        returnFees: 'https://schema.org/FreeReturn',
        refundType: 'https://schema.org/FullRefund',
        merchantReturnLink: `${SITE_URL}/refund-cancellation-policy/`,
      },
    },
  };

  const breadcrumbSchema = {
    '@context': 'https://schema.org',
    '@type': 'BreadcrumbList',
    itemListElement: [
      { '@type': 'ListItem', position: 1, name: 'Home', item: `${SITE_URL}/` },
      { '@type': 'ListItem', position: 2, name: 'Shop', item: `${SITE_URL}/shop/` },
      { '@type': 'ListItem', position: 3, name: p.name.en, item: `${SITE_URL}/product/${p.slug}/` },
    ],
  };

  const waAskUrl = `https://wa.me/${WA_NUMBER}?text=${encodeURIComponent(`Namaste Rupali! I have a question about "${p.name.en}" (${p.sku}, ${formatINR(p.price)}) at ${SITE_URL}/product/${p.slug}/`)}`;

  const pdpBody = `
  <section class="page-hero" style="padding:20px 0;">
    <div class="container">
      <nav class="breadcrumb" aria-label="Breadcrumb">
        <a href="/" data-i18n="nav.home">Home</a> ›
        <a href="/shop/" data-i18n="nav.shop">Shop</a> ›
        <a href="/shop/?category=${p.category}" data-i18n="cat.${p.category}">${esc(i18n.en[`cat.${p.category}`])}</a> ›
        <span data-en="${esc(p.name.en)}" data-hi="${esc(p.name.hi)}" data-mr="${esc(p.name.mr)}">${esc(p.name.en)}</span>
      </nav>
    </div>
  </section>

  <section class="section-tight" data-pdp-id="${esc(p.id)}">
    <div class="container">
      <div class="pdp-grid">
        <div class="pdp-gallery" id="pdp-gallery" title="Click to zoom">
          <img src="${esc(p.image)}" width="${p.width}" height="${p.height}" alt="${esc(p.name.en)}" fetchpriority="high">
        </div>

        <div class="pdp-info">
          <div style="display:flex;align-items:center;gap:10px;flex-wrap:wrap;">
            ${p.badge ? `<span class="badge badge-${p.badge}" data-i18n="badge.${p.badge}">${esc(i18n.en[`badge.${p.badge}`])}</span>` : ''}
            <span data-stock-for="${esc(p.id)}"><span class="badge ${p.defaultStock <= 2 ? 'badge-stock-low' : 'badge-stock-ok'}">${p.defaultStock <= 2 ? `Only ${p.defaultStock} left` : `${p.defaultStock} in stock`}</span></span>
            <span style="font-size:0.8rem;color:var(--ink-light);"><span data-i18n="product.sku">SKU</span>: <strong>${esc(p.sku)}</strong></span>
          </div>

          <h1 data-en="${esc(p.name.en)}" data-hi="${esc(p.name.hi)}" data-mr="${esc(p.name.mr)}">${esc(p.name.en)}</h1>

          <div class="pdp-price-box">
            <span class="pdp-price" data-price-for="${esc(p.id)}">${formatINR(p.price)}</span>
            <span style="color:var(--ink-muted);font-weight:600;">/ <span data-i18n="card.${p.unit}">${esc(i18n.en[`card.${p.unit}`])}</span></span>
            ${p.price >= 999 ? `<span class="pdp-free-ship">🚚 <span data-i18n="product.freeShipNote">${esc(i18n.en['product.freeShipNote'])}</span></span>` : ''}
          </div>

          <p class="pdp-desc" data-en="${esc(p.description.en)}" data-hi="${esc(p.description.hi)}" data-mr="${esc(p.description.mr)}">${esc(p.description.en)}</p>

          <div class="pdp-specs">
            <div class="pdp-spec">
              <div class="pdp-spec-label" data-i18n="product.size">Size / Format</div>
              <div class="pdp-spec-val" data-en="${esc(p.size.en)}" data-hi="${esc(p.size.hi)}" data-mr="${esc(p.size.mr)}">${esc(p.size.en)}</div>
            </div>
            <div class="pdp-spec">
              <div class="pdp-spec-label" data-i18n="product.color">Color Palette</div>
              <div class="pdp-spec-val" data-en="${esc(p.color.en)}" data-hi="${esc(p.color.hi)}" data-mr="${esc(p.color.mr)}">${esc(p.color.en)}</div>
            </div>
            <div class="pdp-spec">
              <div class="pdp-spec-label" data-i18n="product.delivery">Estimated Delivery</div>
              <div class="pdp-spec-val" data-i18n="product.deliveryVal">${esc(i18n.en['product.deliveryVal'])}</div>
            </div>
            <div class="pdp-spec">
              <div class="pdp-spec-label" data-i18n="product.shipping">Shipping</div>
              <div class="pdp-spec-val" data-i18n="product.shippingVal">${esc(i18n.en['product.shippingVal'])}</div>
            </div>
          </div>

          <div class="pdp-buy-row">
            <div class="qty-control" aria-label="Quantity">
              <button type="button" class="qty-btn" id="pdp-qty-dec" aria-label="Decrease quantity">−</button>
              <span class="qty-val" id="pdp-qty-val">1</span>
              <button type="button" class="qty-btn" id="pdp-qty-inc" aria-label="Increase quantity">+</button>
            </div>
            <button type="button" class="btn btn-primary btn-lg" data-add-cart="${esc(p.id)}" data-use-pdp-qty="1" data-i18n="card.addToCart">Add to Cart</button>
            <button type="button" class="btn btn-gold btn-lg" data-add-cart="${esc(p.id)}" data-use-pdp-qty="1" data-buy-now="1" data-i18n="product.buyNow">Buy Now</button>
          </div>

          <div style="margin-bottom:18px;">
            <a href="${waAskUrl}" target="_blank" rel="noopener noreferrer" class="btn btn-whatsapp btn-sm">
              ${ICONS.wa} <span data-i18n="product.whatsappAsk">${esc(i18n.en['product.whatsappAsk'])}</span>
            </a>
          </div>

          <div class="pdp-notice-box">
            <strong>📹 <span data-i18n="product.unboxing">${esc(i18n.en['product.unboxing'])}</span></strong>
            <div style="margin-top:4px;font-size:0.83rem;color:var(--ink-muted);">Record a continuous, uncut 360° unboxing video starting from the sealed parcel label. <a href="/refund-cancellation-policy/" style="color:var(--maroon);font-weight:700;text-decoration:underline;">View full policy →</a></div>
          </div>

          <div class="card-panel" style="padding:20px 22px;">
            <h2 style="font-size:1.12rem;margin:0 0 8px;" data-i18n="product.careHeading">Care & Highlights</h2>
            <ul class="pdp-care-list">
              <li data-i18n="product.care1">${esc(i18n.en['product.care1'])}</li>
              <li data-i18n="product.care2">${esc(i18n.en['product.care2'])}</li>
              <li data-i18n="product.care3">${esc(i18n.en['product.care3'])}</li>
              <li data-i18n="product.care4">${esc(i18n.en['product.care4'])}</li>
            </ul>
          </div>
        </div>
      </div>

      <div style="margin-top:64px;">
        <h2 class="section-title" style="font-size:1.85rem;margin-bottom:22px;" data-i18n="product.related">Complete Your Festive Set</h2>
        <div class="product-grid">${related.map(productCardHtml).join('')}</div>
      </div>
    </div>
  </section>
  `;

  writeFile(
    `product/${p.slug}/index.html`,
    renderLayout({
      title: `${p.name.en} (${formatINR(p.price)}) | Rupraj Collection`,
      description: smartTruncate(`${p.description.en} Handmade woolen rangoli by Rupali, Nashik. Free delivery ₹999+.`, 158),
      canonicalPath: `/product/${p.slug}/`,
      ogImage: `${SITE_URL}${p.image}`,
      ogImageWidth: p.width,
      ogImageHeight: p.height,
      ogImageAlt: p.name.en,
      ogType: 'product',
      activeNav: 'shop',
      jsonLd: [productSchema, breadcrumbSchema],
      bodyHtml: pdpBody,
      extraScripts: ['/assets/js/product.js'],
    })
  );
}

// =========================================================================
// 4. CART PAGE (/cart/)
// =========================================================================
writeFile(
  'cart/index.html',
  renderLayout({
    title: 'Shopping Cart | Rupraj Collection',
    description: 'Review your handmade woolen rangoli cart. Free Pan-India delivery on orders ₹999 & above.',
    canonicalPath: '/cart/',
    noindex: true,
    bodyHtml: `
    <section class="page-hero"><div class="container"><nav class="breadcrumb"><a href="/">Home</a> › <span data-i18n="cart.title">Your Cart</span></nav><h1 class="page-title" data-i18n="cart.title">Your Cart</h1></div></section>
    <section class="section-tight"><div class="container" id="cart-page-content"></div></section>`,
  })
);

// =========================================================================
// 5. CHECKOUT PAGE (/checkout/)
// =========================================================================
const INDIAN_STATES = [
  'Maharashtra', 'Gujarat', 'Karnataka', 'Madhya Pradesh', 'Delhi', 'Telangana',
  'Tamil Nadu', 'Rajasthan', 'Uttar Pradesh', 'West Bengal', 'Goa', 'Andhra Pradesh',
  'Kerala', 'Punjab', 'Haryana', 'Bihar', 'Odisha', 'Assam', 'Chhattisgarh',
  'Jharkhand', 'Uttarakhand', 'Himachal Pradesh', 'Jammu and Kashmir', 'Chandigarh',
  'Puducherry', 'Tripura', 'Meghalaya', 'Manipur', 'Nagaland', 'Arunachal Pradesh',
  'Mizoram', 'Sikkim', 'Ladakh', 'Dadra and Nagar Haveli and Daman and Diu',
];

writeFile(
  'checkout/index.html',
  renderLayout({
    title: 'Secure Checkout | Rupraj Collection',
    description: 'Complete your order securely via Razorpay UPI, Cards, or NetBanking.',
    canonicalPath: '/checkout/',
    noindex: true,
    bodyHtml: `
    <section class="page-hero">
      <div class="container">
        <nav class="breadcrumb"><a href="/">Home</a> › <a href="/cart/">Cart</a> › <span>Checkout</span></nav>
        <h1 class="page-title" data-i18n="checkout.title">Secure Checkout</h1>
        <p class="page-subtitle" data-i18n="checkout.subtitle">${esc(i18n.en['checkout.subtitle'])}</p>
      </div>
    </section>

    <section class="section-tight">
      <div class="container">
        <div id="checkout-success" class="card-panel" style="max-width:720px;margin:18px auto 36px;text-align:center;padding:42px 32px;border-top:5px solid var(--green);" hidden>
          <div style="width:68px;height:68px;border-radius:50%;background:var(--green-soft);color:var(--green);display:inline-flex;align-items:center;justify-content:center;font-size:2rem;margin:0 auto 14px;border:2px solid #b7dec7;">✓</div>
          <h2 style="font-size:2.15rem;color:var(--green);margin:0 0 8px;" data-i18n="checkout.successTitle">Order Confirmed!</h2>
          <p style="color:var(--ink-muted);max-width:520px;margin:0 auto 24px;" data-i18n="checkout.successDesc">${esc(i18n.en['checkout.successDesc'])}</p>
          <div style="background:var(--bg);border:1px solid var(--border);border-radius:14px;padding:20px;text-align:left;max-width:520px;margin:0 auto 24px;font-size:0.94rem;">
            <div style="display:flex;justify-content:space-between;padding:5px 0;"><span>Order ID:</span><strong id="succ-order-id" class="tabular-nums">—</strong></div>
            <div style="display:flex;justify-content:space-between;padding:5px 0;"><span>Invoice No:</span><strong id="succ-invoice-no" class="tabular-nums">—</strong></div>
            <div style="display:flex;justify-content:space-between;padding:5px 0;"><span>Payment ID:</span><strong id="succ-payment-id" class="tabular-nums" style="font-size:0.86rem;">—</strong></div>
            <div id="succ-items" style="margin:12px 0;padding-top:10px;border-top:1px solid var(--border);"></div>
            <div style="display:flex;justify-content:space-between;padding:8px 0 4px;border-top:2px solid var(--maroon);font-size:1.08rem;"><span><strong>Total Paid</strong></span><strong id="succ-total" style="color:var(--maroon);" class="tabular-nums">—</strong></div>
            <div style="display:flex;justify-content:space-between;padding:5px 0;font-size:0.86rem;color:var(--ink-muted);"><span>Est. Delivery:</span><strong>15–20 days (Handmade in Nashik)</strong></div>
            <div style="margin-top:10px;padding-top:10px;border-top:1px solid var(--border);font-size:0.84rem;color:var(--ink-muted);"><strong>Delivering to:</strong><br><span id="succ-address">—</span></div>
          </div>
          <div style="display:flex;gap:12px;justify-content:center;flex-wrap:wrap;margin-bottom:20px;">
            <a id="succ-invoice-btn" href="/track-order/" class="btn btn-primary btn-lg" data-i18n="checkout.viewInvoice">View & Download Invoice</a>
            <a id="succ-track-btn" href="/track-order/" class="btn btn-outline btn-lg" data-i18n="checkout.trackLink">Track This Order</a>
            <a href="/shop/" class="btn btn-gold btn-lg" data-i18n="cart.continueShopping">Browse Collection</a>
          </div>
          <div style="background:#fff8ec;border:1px solid #ecc684;border-radius:10px;padding:12px 16px;font-size:0.84rem;color:var(--ink);max-width:520px;margin:0 auto;text-align:left;line-height:1.5;">
            <strong>📹 Important Unboxing Reminder:</strong> Please record a continuous, uncut 360° unboxing video starting from the sealed parcel shipping label. This is required for any damage or wrong-item claim (within 48 hours of delivery).
          </div>
        </div>

        <div id="checkout-grid" class="two-col-layout">
          <form id="checkout-form" class="card-panel">
            <h2 data-i18n="checkout.contactHeading">1. Customer & Delivery Details</h2>
            <div id="checkout-error" class="alert alert-error" hidden></div>

            <div class="form-grid">
              <div class="form-group full">
                <label class="form-label" for="co-name" data-i18n="checkout.fullName">Full Name *</label>
                <input class="form-input" id="co-name" name="name" type="text" required autocomplete="name" placeholder="e.g. Priya Deshmukh">
              </div>
              <div class="form-group">
                <label class="form-label" for="co-email" data-i18n="checkout.email">Email Address (for Invoice) *</label>
                <input class="form-input" id="co-email" name="email" type="email" required autocomplete="email" placeholder="you@example.com">
              </div>
              <div class="form-group">
                <label class="form-label" for="co-phone" data-i18n="checkout.phone">10-Digit Mobile Number *</label>
                <input class="form-input" id="co-phone" name="phone" type="tel" required pattern="[0-9+\\s-]{10,14}" autocomplete="tel" placeholder="98XXXXXXXX">
              </div>
              <div class="form-group full">
                <label class="form-label" for="co-addr1" data-i18n="checkout.address1">House / Flat No., Building, Street *</label>
                <input class="form-input" id="co-addr1" name="addressLine1" type="text" required autocomplete="address-line1">
              </div>
              <div class="form-group full">
                <label class="form-label" for="co-addr2" data-i18n="checkout.address2">Landmark / Area (Optional)</label>
                <input class="form-input" id="co-addr2" name="addressLine2" type="text" autocomplete="address-line2">
              </div>
              <div class="form-group">
                <label class="form-label" for="co-city" data-i18n="checkout.city">City *</label>
                <input class="form-input" id="co-city" name="city" type="text" required autocomplete="address-level2">
              </div>
              <div class="form-group">
                <label class="form-label" for="co-state" data-i18n="checkout.state">State *</label>
                <select class="form-select" id="co-state" name="state" required>
                  ${INDIAN_STATES.map((s) => `<option value="${s}">${s}</option>`).join('')}
                </select>
              </div>
              <div class="form-group">
                <label class="form-label" for="co-pin" data-i18n="checkout.pincode">6-Digit PIN Code *</label>
                <input class="form-input" id="co-pin" name="pincode" type="text" required pattern="[1-9][0-9]{5}" maxlength="6" inputmode="numeric" placeholder="422002">
              </div>
              <div class="form-group full">
                <label class="form-label" for="co-notes" data-i18n="checkout.notes">Order Notes / Gift Message (Optional)</label>
                <textarea class="form-textarea" id="co-notes" name="notes" placeholder="Optional gift note or preferred color request..."></textarea>
              </div>
            </div>

            <label class="checkbox-box">
              <input type="checkbox" name="acceptedPolicy" required>
              <span data-i18n="checkout.policyAck">${esc(i18n.en['checkout.policyAck'])}</span>
            </label>

            <button type="submit" id="checkout-pay-btn" class="btn btn-primary btn-lg btn-block" data-i18n="checkout.payBtn">Pay Securely with Razorpay</button>
          </form>

          <div class="card-panel sticky-summary">
            <h2 data-i18n="checkout.summaryTitle">Order Summary</h2>
            <div id="checkout-summary"></div>
          </div>
        </div>
      </div>
    </section>`,
    extraScripts: ['/assets/js/checkout.js'],
  })
);

// =========================================================================
// 6. INVOICE (/invoice/) & TRACK ORDER (/track-order/)
// =========================================================================
writeFile(
  'invoice/index.html',
  renderLayout({
    title: 'Invoice | Rupraj Collection',
    description: 'Printable official order invoice from Rupraj Collection.',
    canonicalPath: '/invoice/',
    noindex: true,
    bodyHtml: `<section class="section-tight"><div class="container invoice-wrap" id="invoice-container"><p style="text-align:center;color:var(--ink-muted);">Loading your invoice...</p></div></section>`,
    extraScripts: ['/assets/js/invoice.js'],
  })
);

writeFile(
  'track-order/index.html',
  renderLayout({
    title: 'Track Your Order & Download Invoice | Rupraj Collection',
    description: 'Track your handmade woolen rangoli order status and access your payment invoice.',
    canonicalPath: '/track-order/',
    activeNav: 'track',
    jsonLd: breadcrumbJsonLd([['Home', '/'], ['Track Order', '/track-order/']]),
    bodyHtml: `
    <section class="page-hero">
      <div class="container">
        <nav class="breadcrumb"><a href="/">Home</a> › <span>Track Order</span></nav>
        <h1 class="page-title" data-i18n="nav.track">Track Order</h1>
        <p class="page-subtitle">Enter your Order ID (e.g. RC-261225-XXXX) and the phone number or email used during checkout.</p>
      </div>
    </section>
    <section class="section-tight">
      <div class="container" style="max-width:740px;">
        <form id="track-form" class="card-panel">
          <div class="form-grid">
            <div class="form-group">
              <label class="form-label" for="tr-id">Order ID *</label>
              <input class="form-input" id="tr-id" name="order_id" required placeholder="RC-261225-XXXX">
            </div>
            <div class="form-group">
              <label class="form-label" for="tr-contact">Mobile Number or Email *</label>
              <input class="form-input" id="tr-contact" name="contact" required placeholder="98XXXXXXXX or email">
            </div>
          </div>
          <button type="submit" class="btn btn-primary btn-lg" style="margin-top:16px;">Find Order & Invoice</button>
        </form>
        <div id="track-result"></div>
      </div>
    </section>`,
    extraScripts: ['/assets/js/track.js'],
  })
);

// =========================================================================
// 7. ABOUT (/about/) & CONTACT (/contact/)
// =========================================================================
writeFile(
  'about/index.html',
  renderLayout({
    title: 'Our Story — Handmade Woolen Rangoli by Rupali | Rupraj Collection',
    description: 'Meet Rupali Raju Shirsath of Rupraj Collection in Nashik, Maharashtra. Handcrafted washable woolen rangolis made with devotion for Indian homes.',
    canonicalPath: '/about/',
    activeNav: 'about',
    jsonLd: [
      {
        '@context': 'https://schema.org',
        '@type': 'AboutPage',
        name: 'Our Story — Rupraj Collection',
        url: `${SITE_URL}/about/`,
        mainEntity: { '@id': `${SITE_URL}/#store` },
      },
      breadcrumbJsonLd([['Home', '/'], ['Our Story', '/about/']]),
    ],
    bodyHtml: `
    <section class="page-hero">
      <div class="container">
        <nav class="breadcrumb"><a href="/">Home</a> › <span>Our Story</span></nav>
        <h1 class="page-title" data-i18n="nav.about">Our Story</h1>
        <p class="page-subtitle">Traditional Maharashtrian rangoli artistry, thoughtfully reimagined in soft, washable wool in Nashik.</p>
      </div>
    </section>
    <section class="section-tight">
      <div class="container">
        <div class="prose-card">
          <div data-lang-content="en">
            <h2>Woolen Rangoli by Rupali</h2>
            <p><strong>Rupraj Collection</strong> began in <strong>Nashik, Maharashtra</strong> with a heartfelt vision by <strong>Rupali Raju Shirsath</strong>: to keep the sacred warmth of traditional Indian rangolis alive in every busy modern home—without hours of bending over powder colors, wind ruining your hard work, or messy stains around children and pets.</p>
            <p>Every piece in our collection—from auspicious <em>Lakshmi Pavle</em> and <em>Umbra Patti</em> doorway runners to intricate <em>Swastik Chaurang covers</em> and heirloom 4-foot mandalas—is handmade using rich, colorfast woolen yarn. Once a festival concludes, simply dust lightly, fold or roll, and store safely until the next celebration.</p>
            <h2>Why Families Across India Choose Us</h2>
            <ul>
              <li><strong>Washable & Reusable:</strong> Gently hand-wash in cold water with mild soap and dry flat in shade.</li>
              <li><strong>Non-Slip & Lightweight:</strong> Sits naturally on marble, vitrified tile, granite, and wooden floors.</li>
              <li><strong>Eco-Friendly & Safe:</strong> Zero synthetic chemical powders, safe for toddlers and pets.</li>
              <li><strong>Small-Batch Craftsmanship:</strong> Each item is held in limited ready stock or freshly handcrafted to order (15–20 days estimated delivery).</li>
              <li><strong>Custom & Bulk Gifting:</strong> We craft matching colorways for weddings, Ganeshotsav, Haldi-Kunku, Gruhapravesh, and Diwali return gifts.</li>
            </ul>
            <h2>Visit or Reach Us</h2>
            <p><strong>Rupali Raju Shirsath — Rupraj Collection</strong><br>${ADDRESS}<br>Phone / WhatsApp: <a href="tel:+919403164798" style="color:var(--maroon);font-weight:700;">${PHONE}</a><br>Email: <a href="mailto:${EMAIL}" style="color:var(--maroon);">${EMAIL}</a></p>
          </div>
          <div data-lang-content="hi" hidden>
            <h2>रूपाली द्वारा हस्तनिर्मित ऊनी रंगोली</h2>
            <p><strong>रूपराज कलेक्शन</strong> की शुरुआत <strong>नासिक, महाराष्ट्र</strong> में <strong>रूपाली राजू शिरसाठ</strong> द्वारा इस भावना के साथ हुई कि हर भारतीय घर में पारंपरिक रंगोली की शुभता बनी रहे—बिना घंटों झुकने, हवा में रंग उड़ने या सफाई की चिंता के।</p>
            <p>शुभ लक्ष्मी पगले, उंबरा पट्टी, स्वस्तिक चौरंग कवर से लेकर 4-फीट भव्य मंडला तक हर पीस उत्तम गुणवत्ता के ऊनी धागों से प्यार से बनाया जाता है।</p>
            <ul>
              <li><strong>धोने योग्य और टिकाऊ:</strong> ठंडे पानी और हल्के साबुन से आसानी से धोएं।</li>
              <li><strong>बच्चों और पालतू जानवरों के लिए सुरक्षित:</strong> कोई रासायनिक पाउडर नहीं।</li>
              <li><strong>संपूर्ण भारत में डिलीवरी:</strong> ₹999+ पर मुफ्त डिलीवरी (अनुमानित समय: 15–20 दिन)।</li>
            </ul>
            <p><strong>पता:</strong> ${ADDRESS}<br><strong>फ़ोन / व्हाट्सऐप:</strong> ${PHONE}</p>
          </div>
          <div data-lang-content="mr" hidden>
            <h2>रूपाली यांनी साकारलेल्या हस्तनिर्मित लोकरी रांगोळ्या</h2>
            <p><strong>रूपराज कलेक्शन</strong>ची सुरुवात <strong>नाशिक, महाराष्ट्र</strong> येथे <strong>रूपाली राजू शिरसाठ</strong> यांनी एका सुंदर विचाराने केली—प्रत्येक सणसमारंभात घराच्या उंबऱ्यावरची आणि देवघरासमोरची पारंपरिक रांगोळी नेहमी ताजी व सुंदर दिसावी, तीही दररोज तासनतास रांगोळी न काढता!</p>
            <p>लक्ष्मी पावले, उंबरा पट्टी, स्वस्तिक चौरंग कव्हर, नैवेद्याचे पान, आणि 4 फुटी भव्य मंडलापर्यंत सर्व डिझाइन्स उत्तम प्रतीच्या लोकरीच्या धाग्यांतून प्रेमाने तयार केल्या जातात.</p>
            <ul>
              <li><strong>धुण्यास योग्य व पुन्हा वापरता येणारी:</strong> थंड पाण्यात सौम्य साबणाने धुऊन सावलीत वाळवा.</li>
              <li><strong>घसरण न होणारी (Non-Slip):</strong> फरशी, टाईल्स आणि लाकडावर व्यवस्थित बसते.</li>
              <li><strong>संपूर्ण भारतात पार्सल सुविधा:</strong> ₹999+ वर मोफत डिलिव्हरी (अंदाजे 15–20 दिवस).</li>
            </ul>
            <p><strong>पत्ता:</strong> ${ADDRESS}<br><strong>फोन / व्हॉट्सअॅप:</strong> ${PHONE}</p>
          </div>
          <div style="margin-top:28px;display:flex;gap:12px;flex-wrap:wrap;">
            <a href="/shop/" class="btn btn-primary">Explore the Collection</a>
            <a href="/contact/" class="btn btn-outline">Contact for Custom Orders</a>
          </div>
        </div>
      </div>
    </section>`,
  })
);

writeFile(
  'contact/index.html',
  renderLayout({
    title: 'Contact Us & Custom Orders | Rupraj Collection Nashik',
    description: 'Contact Rupali Raju Shirsath at Rupraj Collection, Nashik for handmade woolen rangoli orders, wedding gifts, and custom sizes. Call/WhatsApp +91 9403164798.',
    canonicalPath: '/contact/',
    activeNav: 'contact',
    jsonLd: [
      {
        '@context': 'https://schema.org',
        '@type': 'ContactPage',
        name: 'Contact Us — Rupraj Collection',
        url: `${SITE_URL}/contact/`,
        mainEntity: { '@id': `${SITE_URL}/#store` },
      },
      breadcrumbJsonLd([['Home', '/'], ['Contact', '/contact/']]),
    ],
    bodyHtml: `
    <section class="page-hero">
      <div class="container">
        <nav class="breadcrumb"><a href="/">Home</a> › <span>Contact</span></nav>
        <h1 class="page-title" data-i18n="nav.contact">Contact Us</h1>
        <p class="page-subtitle">Questions about sizing, custom color palettes, bulk wedding return gifts, or an existing order? We are happy to help!</p>
      </div>
    </section>
    <section class="section-tight">
      <div class="container two-col-layout">
        <form id="contact-form" class="card-panel">
          <h2>Send a Message / Custom Request</h2>
          <div id="contact-status"></div>
          <input type="text" name="website" tabindex="-1" autocomplete="off" style="display:none;" aria-hidden="true">
          <div class="form-grid">
            <div class="form-group">
              <label class="form-label" for="ct-name">Your Name *</label>
              <input class="form-input" id="ct-name" name="name" required>
            </div>
            <div class="form-group">
              <label class="form-label" for="ct-phone">Mobile / WhatsApp Number *</label>
              <input class="form-input" id="ct-phone" name="phone" type="tel" required placeholder="98XXXXXXXX">
            </div>
            <div class="form-group">
              <label class="form-label" for="ct-email">Email (Optional)</label>
              <input class="form-input" id="ct-email" name="email" type="email">
            </div>
            <div class="form-group">
              <label class="form-label" for="ct-topic">Topic</label>
              <select class="form-select" id="ct-topic" name="topic">
                <option value="custom-order">Custom Size / Color Order</option>
                <option value="bulk-gifting">Bulk / Return Gift Order</option>
                <option value="order-support">Existing Order Support</option>
                <option value="damage-claim">Damage Claim (with Unboxing Video)</option>
                <option value="general">General Question</option>
              </select>
            </div>
            <div class="form-group full">
              <label class="form-label" for="ct-msg">Message *</label>
              <textarea class="form-textarea" id="ct-msg" name="message" required placeholder="Share design SKU, preferred colors, quantity, or your Order ID..."></textarea>
            </div>
          </div>
          <button type="submit" class="btn btn-primary btn-lg" style="margin-top:16px;">Send Inquiry</button>
        </form>

        <div class="card-panel">
          <h2>Store & Support Details</h2>
          <p style="font-size:0.95rem;color:var(--ink-muted);line-height:1.7;">
            <strong>Business Name:</strong> Rupraj Collection (Woolen Rangoli by Rupali)<br>
            <strong>Proprietor:</strong> Rupali Raju Shirsath<br>
            <strong>Address:</strong> ${ADDRESS}<br><br>
            <strong>Phone / WhatsApp:</strong> <a href="tel:+919403164798" style="color:var(--maroon);font-weight:700;">${PHONE}</a><br>
            <strong>Email:</strong> <a href="mailto:${EMAIL}" style="color:var(--maroon);font-weight:700;">${EMAIL}</a><br>
            <strong>Support Hours:</strong> Mon–Sat, 10:00 AM – 7:00 PM IST<br>
            <strong>Response Time:</strong> Within 24 hours
          </p>
          <a href="https://wa.me/${WA_NUMBER}?text=${encodeURIComponent('Namaste Rupali! I have a question regarding Rupraj Collection.')}" target="_blank" rel="noopener noreferrer" class="btn btn-whatsapp btn-block" style="margin-top:14px;">${ICONS.wa} Chat Directly on WhatsApp</a>
          <div style="margin-top:18px;padding-top:16px;border-top:1px solid var(--border);display:flex;flex-direction:column;gap:10px;">
            <div style="font-size:0.78rem;text-transform:uppercase;letter-spacing:0.08em;color:var(--ink-light);font-weight:700;">Follow Us</div>
            <a href="${INSTAGRAM_URL}" target="_blank" rel="noopener noreferrer" class="social-link social-link-light">${ICONS.instagram}<span>Instagram: @rupraj_collection</span></a>
            <a href="${FACEBOOK_URL}" target="_blank" rel="noopener noreferrer" class="social-link social-link-light">${ICONS.facebook}<span>Facebook: Rupraj Collection By Rupali</span></a>
          </div>
        </div>
      </div>
    </section>`,
    extraScripts: ['/assets/js/contact.js'],
  })
);

// =========================================================================
// 8. RAZORPAY VERIFICATION & POLICY PAGES
// =========================================================================
writeFile(
  'privacy-policy/index.html',
  renderLayout({
    title: 'Privacy Policy | Rupraj Collection',
    description: 'How Rupraj Collection collects, protects, and uses customer information when placing orders through ruprajcollection.pages.dev.',
    canonicalPath: '/privacy-policy/',
    jsonLd: breadcrumbJsonLd([['Home', '/'], ['Privacy Policy', '/privacy-policy/']]),
    bodyHtml: `
    <section class="page-hero"><div class="container"><nav class="breadcrumb"><a href="/">Home</a> › <span>Privacy Policy</span></nav><h1 class="page-title" data-i18n="footer.privacy">Privacy Policy</h1></div></section>
    <section class="section-tight"><div class="container"><div class="prose-card">
      <div class="prose-meta">Effective Date: 25 December 2026 • Domain: ruprajcollection.pages.dev</div>
      <p>Rupraj Collection (“we”, “our”, “us”), operated by <strong>Rupali Raju Shirsath</strong> in Nashik, Maharashtra, respects your privacy. This Privacy Policy explains how we collect, use, and protect personal information when you visit <strong>https://ruprajcollection.pages.dev</strong> or place an order.</p>
      <h2>1. Information We Collect</h2>
      <ul>
        <li><strong>Order & Delivery Details:</strong> Name, email address, phone number, shipping address, city, state, PIN code, and optional gift notes.</li>
        <li><strong>Payment Details:</strong> Payments are processed securely through <strong>Razorpay</strong>. We do <strong>not</strong> store your credit/debit card number, CVV, UPI PIN, or net banking password on our servers. We store only Razorpay order/payment IDs for verification and invoicing.</li>
        <li><strong>Inquiry Details:</strong> Information voluntarily submitted through our custom order / contact form.</li>
        <li><strong>Browser Storage:</strong> We use essential <code>localStorage</code> solely to remember your shopping cart and chosen language (English / Hindi / Marathi).</li>
      </ul>
      <h2>2. How We Use Your Information</h2>
      <ul>
        <li>To verify stock, process orders, generate invoices, and ship your handmade rangolis across India.</li>
        <li>To communicate order status, dispatch tracking numbers, and customer support responses.</li>
        <li>To prevent fraud, price tampering, and unauthorized payment claims.</li>
      </ul>
      <h2>3. Sharing of Information</h2>
      <p>We never sell, rent, or trade your personal information. We share only the minimum required data with trusted partners strictly to fulfill your order: <strong>Razorpay</strong> (payment processing), <strong>Cloudflare</strong> (secure hosting & database), and courier/shipping partners (delivery).</p>
      <h2>4. Data Security & Retention</h2>
      <p>All website traffic is encrypted using HTTPS/TLS. Order records and invoices are retained as necessary for accounting, tax, and customer support obligations.</p>
      <h2>5. Your Rights & Grievance Contact</h2>
      <p>You may request correction or deletion of your contact inquiry data at any time (excluding mandatory invoice records). Contact our Grievance Officer:</p>
      <p><strong>Rupali Raju Shirsath</strong><br>Rupraj Collection, ${ADDRESS}<br>Phone: ${PHONE} | Email: <a href="mailto:${EMAIL}" style="color:var(--maroon);">${EMAIL}</a></p>
    </div></div></section>`,
  })
);

writeFile(
  'terms-and-conditions/index.html',
  renderLayout({
    title: 'Terms & Conditions | Rupraj Collection',
    description: 'Terms and conditions governing purchases, pricing, handmade variations, intellectual property, and dispute jurisdiction at Rupraj Collection.',
    canonicalPath: '/terms-and-conditions/',
    jsonLd: breadcrumbJsonLd([['Home', '/'], ['Terms & Conditions', '/terms-and-conditions/']]),
    bodyHtml: `
    <section class="page-hero"><div class="container"><nav class="breadcrumb"><a href="/">Home</a> › <span>Terms & Conditions</span></nav><h1 class="page-title" data-i18n="footer.terms">Terms & Conditions</h1></div></section>
    <section class="section-tight"><div class="container"><div class="prose-card">
      <div class="prose-meta">Effective Date: 25 December 2026 • Applicable across India</div>
      <p>By accessing or purchasing from <strong>https://ruprajcollection.pages.dev</strong> (owned and operated by <strong>Rupali Raju Shirsath, Rupraj Collection, Nashik</strong>), you agree to the following Terms & Conditions.</p>
      <h2>1. Handmade Product Nature</h2>
      <p>All woolen rangolis are handcrafted in small batches. Minor variations in yarn shade, petal alignment, thickness, or dimensions (±0.5 inch) are inherent qualities of handmade craftsmanship and are not considered defects. Display props shown in photographs (such as steel plates/thalis, diyas, or idols) are not included unless explicitly stated in the product title.</p>
      <h2>2. Pricing, Taxes & Server Verification</h2>
      <p>All prices are listed in <strong>Indian Rupees (INR ₹)</strong>. Shipping is <strong>FREE</strong> on orders of <strong>₹999 and above</strong>; a flat <strong>₹99</strong> shipping charge applies to orders below ₹999. Every order total is recalculated authoritatively on our server at checkout before payment is initiated. We reserve the right to cancel and refund any order affected by an obvious typographical pricing error.</p>
      <h2>3. Stock Availability</h2>
      <p>Stock is strictly limited because items are handmade. In the rare event two customers purchase the last unit simultaneously, we will either offer to handcraft a replacement within an agreed timeline or issue a full refund for the unavailable item.</p>
      <h2>4. Delivery Timeline & Unboxing Proof</h2>
      <p>Estimated delivery across India is <strong>15–20 days</strong>. Returns, replacements, and refunds are strictly governed by our <a href="/refund-cancellation-policy/" style="color:var(--maroon);font-weight:700;text-decoration:underline;">Returns, Refunds & Cancellation Policy</a>, including the mandatory continuous unboxing video requirement for any damage or wrong-item claim.</p>
      <h2>5. Payments & Invoices</h2>
      <p>Payments are collected online via Razorpay (UPI, cards, net banking, wallets). A numbered retail invoice is generated automatically upon successful payment verification and remains accessible through our Track Order page.</p>
      <h2>6. Intellectual Property</h2>
      <p>All product photographs, descriptions, logos, and website designs belong to Rupraj Collection and may not be copied or reused commercially without written permission.</p>
      <h2>7. Governing Law & Jurisdiction</h2>
      <p>These terms are governed by the laws of India. Any disputes shall be subject to the exclusive jurisdiction of the courts in <strong>Nashik, Maharashtra, India</strong>.</p>
    </div></div></section>`,
  })
);

writeFile(
  'shipping-policy/index.html',
  renderLayout({
    title: 'Shipping & Delivery Policy | Rupraj Collection',
    description: 'Estimated 15–20 days delivery across India. Free shipping on orders ₹999 & above, ₹99 flat delivery below ₹999. Safe protective packaging from Nashik.',
    canonicalPath: '/shipping-policy/',
    jsonLd: breadcrumbJsonLd([['Home', '/'], ['Shipping & Delivery Policy', '/shipping-policy/']]),
    bodyHtml: `
    <section class="page-hero"><div class="container"><nav class="breadcrumb"><a href="/">Home</a> › <span>Shipping & Delivery Policy</span></nav><h1 class="page-title" data-i18n="footer.shipping">Shipping & Delivery Policy</h1></div></section>
    <section class="section-tight"><div class="container"><div class="prose-card">
      <div class="prose-meta">Effective Date: 25 December 2026 • Dispatching from Nashik, Maharashtra</div>
      <h2>1. Shipping Charges</h2>
      <ul>
        <li><strong>Orders ₹999 and above:</strong> <strong>FREE</strong> Pan-India delivery!</li>
        <li><strong>Orders below ₹999:</strong> Flat <strong>₹99</strong> delivery charge anywhere in India.</li>
      </ul>
      <h2>2. Estimated Delivery Timeline</h2>
      <p>Because our woolen rangolis are handmade in small batches and carefully quality-checked, estimated delivery across India is <strong>15–20 days</strong> from order confirmation.</p>
      <ul>
        <li><strong>Preparation & Quality Check:</strong> Ready-stock items are inspected and packed within 3–5 business days; made-to-order/custom pieces may take slightly longer.</li>
        <li><strong>Transit Time:</strong> Once dispatched from Nashik via reliable Indian courier services / India Post, transit generally takes 5–12 days depending on your PIN code.</li>
        <li><strong>Festival Peak Seasons:</strong> During Diwali, Ganeshotsav, and Navratri, please order well in advance to account for courier rush.</li>
      </ul>
      <h2>3. Packaging & Protection</h2>
      <p>Every order is folded/rolled cleanly and packed in protective moisture-resistant wrapping and sturdy outer packaging so wool fibers arrive vibrant and undamaged.</p>
      <h2>4. Order Tracking</h2>
      <p>Once your parcel ships, we update the tracking details on the <a href="/track-order/" style="color:var(--maroon);font-weight:700;text-decoration:underline;">Track Order</a> page and share updates via WhatsApp/email. Please double-check your full address, landmark, PIN code, and active 10-digit mobile number at checkout. Re-delivery charges due to incorrect address or uncollected parcels are borne by the customer.</p>
      <h2>5. Mandatory Unboxing Reminder</h2>
      <p>Upon receiving your sealed parcel, please record a <strong>continuous, uncut 360° unboxing video</strong> clearly showing the sealed packaging and shipping label before opening. This protects you in the rare event of transit damage.</p>
      <h2>6. Shipping Support</h2>
      <p>Questions about delivery? Call or WhatsApp us at <strong>${PHONE}</strong> or email <a href="mailto:${EMAIL}" style="color:var(--maroon);">${EMAIL}</a>.</p>
    </div></div></section>`,
  })
);

writeFile(
  'refund-cancellation-policy/index.html',
  renderLayout({
    title: 'Returns, Refunds & Cancellation Policy | Rupraj Collection',
    description: 'Strict unboxing video proof policy for handmade woolen rangoli damage claims. Read cancellation rules, eligibility criteria, and refund timelines.',
    canonicalPath: '/refund-cancellation-policy/',
    jsonLd: breadcrumbJsonLd([['Home', '/'], ['Returns, Refunds & Cancellation Policy', '/refund-cancellation-policy/']]),
    bodyHtml: `
    <section class="page-hero"><div class="container"><nav class="breadcrumb"><a href="/">Home</a> › <span>Returns, Refunds & Cancellation</span></nav><h1 class="page-title" data-i18n="footer.refund">Returns, Refunds & Cancellation Policy</h1></div></section>
    <section class="section-tight"><div class="container"><div class="prose-card">
      <div class="prose-meta">Effective Date: 25 December 2026 • Please read carefully before placing an order</div>
      <div class="alert alert-warn">
        <strong>Mandatory Proof Requirement:</strong> We do <strong>NOT</strong> accept casual returns, exchanges, or change-of-mind refunds. A replacement or refund is considered <strong>ONLY</strong> if the parcel arrives physically damaged, defective, or contains the wrong item—<strong>strictly verified by a continuous, uncut unboxing video</strong>.
      </div>
      <h2>1. Strict Unboxing Video Proof (Non-Negotiable)</h2>
      <p>To be eligible for a damage, missing-item, or wrong-product claim, your video must satisfy <strong>all</strong> of the following:</p>
      <ol>
        <li><strong>Start BEFORE opening:</strong> Show the sealed parcel from all sides (360°) with the original shipping label and Order ID clearly readable.</li>
        <li><strong>One continuous uncut take:</strong> No pauses, cuts, edits, jumps, or fast-forwarding while opening the outer box/bag and inspecting every item inside.</li>
        <li><strong>Clearly show the issue:</strong> Bring any transit damage, tear, missing piece, or wrong design clearly into camera focus with good lighting.</li>
        <li><strong>Report within 48 hours of delivery:</strong> Share your video, Order ID, and invoice number via WhatsApp at <strong>${PHONE}</strong> or email <a href="mailto:${EMAIL}" style="color:var(--maroon);">${EMAIL}</a> within <strong>48 hours</strong> of courier delivery timestamp.</li>
      </ol>
      <p><em>Claims submitted using only still photos, edited videos, videos started after opening the seal, or after 48 hours of delivery cannot be approved.</em></p>
      <h2>2. What Is NOT Eligible for Return or Refund</h2>
      <ul>
        <li>Change of mind, color preference, or ordering the wrong size after dispatch.</li>
        <li>Natural handmade variations (±0.5 inch sizing or minor yarn-dye differences between batches).</li>
        <li>Damage caused after delivery by improper washing (machine wash, hot water, bleach, harsh detergent, or wringing), heat, flames, pets, or misuse.</li>
        <li>Custom-made, personalized, or bulk wedding/return-gift orders once crafting has begun.</li>
        <li>Used, stained, washed, or altered items.</li>
      </ul>
      <h2>3. Cancellation Policy</h2>
      <ul>
        <li><strong>Within 12 hours of payment (before crafting/packing starts):</strong> Full cancellation is accepted. Email or WhatsApp us immediately with your Order ID.</li>
        <li><strong>After 12 hours / once crafting or dispatch begins:</strong> Orders cannot be cancelled because materials and artisan time are already allocated.</li>
      </ul>
      <h2>4. Approved Refunds & Replacements Timeline</h2>
      <p>Once your unboxing video is verified and approved (usually within 2 business days):</p>
      <ul>
        <li><strong>Replacement (Preferred):</strong> We will dispatch a fresh replacement piece at no extra charge (subject to crafting time).</li>
        <li><strong>Refund (When replacement is unavailable):</strong> Approved refunds are initiated within <strong>2 business days</strong> back to your <strong>original Razorpay payment method</strong> (UPI / Card / NetBanking) and typically reflect in your account within <strong>5–7 business days</strong> depending on your bank.</li>
      </ul>
      <p>If required to return a wrongly delivered product, it must be sent back unused in its original protective packaging as instructed by our team.</p>
      <h2>5. Contact for Claims</h2>
      <p><strong>Rupali Raju Shirsath — Rupraj Collection</strong><br>WhatsApp / Phone: <strong>${PHONE}</strong><br>Email: <a href="mailto:${EMAIL}" style="color:var(--maroon);">${EMAIL}</a></p>
    </div></div></section>`,
  })
);

const FAQS = [
  {
    q: 'Are woolen rangolis washable and reusable?',
    a: 'Yes! Every Rupraj Collection woolen rangoli is crafted from durable, colorfast woolen yarn. Simply dust off gently or hand-wash in cold water with mild liquid soap, do not wring, and dry flat in the shade. Never machine wash or bleach.',
  },
  {
    q: 'How long does delivery take?',
    a: 'Estimated delivery across India is 15–20 days from order confirmation. Because our pieces are handmade in small batches in Nashik, please order early for Diwali, Ganeshotsav, Navratri, or weddings.',
  },
  {
    q: 'What are the delivery charges?',
    a: 'Delivery is FREE on all orders of ₹999 and above! For orders below ₹999, we charge a flat ₹99 Pan-India shipping fee.',
  },
  {
    q: 'What is your return and refund policy?',
    a: 'Because items are handmade, we do not offer casual or change-of-mind returns. If an item arrives damaged, missing, or wrong, you must share a continuous, uncut 360° unboxing video starting from the sealed shipping label within 48 hours of delivery. Approved refunds are processed within 5–7 business days.',
  },
  {
    q: 'Do you accept custom colors, sizes, or bulk wedding return gifts?',
    a: 'Yes! We gladly make custom sizes, matching festive colorways, and bulk sets for Haldi-Kunku, weddings, housewarmings, and corporate Diwali gifts. Use our Contact page or WhatsApp us at +91 9403164798.',
  },
  {
    q: 'Will I receive an invoice after paying?',
    a: 'Yes! Immediately after Razorpay verifies your payment, a numbered invoice (RC/2026-27/XXXX) is generated and ready to print or save as PDF. You can also access your invoice anytime from the Track Order page.',
  },
  {
    q: 'Is online payment safe?',
    a: 'Completely safe! All payments run over HTTPS via Razorpay (supporting UPI, GPay, PhonePe, Paytm, Debit/Credit Cards & NetBanking). Moreover, all product prices, shipping, and grand totals are securely recalculated on our server so nothing can be manipulated.',
  },
  {
    q: 'Does the rangoli slip on marble or tile floors?',
    a: 'The soft wool underside grips naturally on marble, vitrified tiles, granite, and wood. For high-wind outdoor balconies, you may lightly anchor edges with brass diyas or small double-sided floor dots.',
  },
];

const faqSchema = {
  '@context': 'https://schema.org',
  '@type': 'FAQPage',
  mainEntity: FAQS.map((f) => ({
    '@type': 'Question',
    name: f.q,
    acceptedAnswer: { '@type': 'Answer', text: f.a },
  })),
};

writeFile(
  'faq/index.html',
  renderLayout({
    title: 'FAQ — Washing, Delivery, Unboxing Policy & Orders | Rupraj Collection',
    description: 'Frequently asked questions about Rupraj Collection handmade woolen rangolis: washing care, 15–20 day delivery, free shipping on ₹999+, unboxing video proof & Razorpay payments.',
    canonicalPath: '/faq/',
    activeNav: 'faq',
    jsonLd: [faqSchema, breadcrumbJsonLd([['Home', '/'], ['FAQ', '/faq/']])],
    bodyHtml: `
    <section class="page-hero">
      <div class="container">
        <nav class="breadcrumb"><a href="/">Home</a> › <span>FAQ</span></nav>
        <h1 class="page-title" data-i18n="nav.faq">Frequently Asked Questions</h1>
        <p class="page-subtitle">Everything you need to know about our handmade woolen rangolis, shipping, washing care, and policies.</p>
      </div>
    </section>
    <section class="section-tight">
      <div class="container">
        <div class="faq-list">
          ${FAQS.map((f) => `<details class="faq-item"><summary>${esc(f.q)}</summary><div class="faq-body">${esc(f.a)}</div></details>`).join('')}
        </div>
      </div>
    </section>`,
  })
);

// =========================================================================
// 9. ADMIN PANEL (/admin/) — noindex, secured by server-side ADMIN_TOKEN
// =========================================================================
writeFile(
  'admin/index.html',
  renderLayout({
    title: 'Admin Dashboard — Stock & Orders | Rupraj Collection',
    description: 'Protected admin panel for managing woolen rangoli stock, prices, orders, invoices, and inquiries.',
    canonicalPath: '/admin/',
    noindex: true,
    bodyHtml: `
    <section class="page-hero" style="padding:26px 0;">
      <div class="container" style="display:flex;justify-content:space-between;align-items:center;flex-wrap:wrap;gap:12px;">
        <div>
          <h1 class="page-title" style="font-size:1.9rem;margin:0;">Rupraj Studio Admin</h1>
          <p style="margin:2px 0 0;font-size:0.88rem;color:var(--ink-muted);">Manage live stock counts, prices, orders, invoices & customer inquiries.</p>
        </div>
        <button type="button" id="admin-logout-btn" class="btn btn-outline btn-sm">Sign Out</button>
      </div>
    </section>
    <section class="section-tight">
      <div class="container">
        <div id="admin-login-view" class="card-panel" style="max-width:440px;margin:20px auto;">
          <h2>Admin Sign In</h2>
          <p style="font-size:0.88rem;color:var(--ink-muted);margin:0 0 16px;">Enter the <code>ADMIN_TOKEN</code> password configured in your Cloudflare Pages secrets (or <code>.dev.vars</code> locally).</p>
          <div id="admin-login-error" class="alert alert-error" hidden></div>
          <form id="admin-login-form">
            <div class="form-group" style="margin-bottom:16px;">
              <label class="form-label" for="admin-password">Admin Password</label>
              <input id="admin-password" class="form-input" type="password" required autocomplete="current-password">
            </div>
            <button type="submit" class="btn btn-primary btn-block">Unlock Dashboard</button>
          </form>
        </div>

        <div id="admin-app-view" hidden>
          <div id="admin-alert"></div>
          <div class="admin-stats" id="admin-stats"></div>
          <div class="admin-tabs">
            <button type="button" class="btn btn-primary btn-sm" data-admin-tab="inventory">📦 Stock & Prices (51)</button>
            <button type="button" class="btn btn-outline btn-sm" data-admin-tab="orders">🧾 Orders & Invoices</button>
            <button type="button" class="btn btn-outline btn-sm" data-admin-tab="inquiries">💬 Custom Inquiries</button>
          </div>
          <div id="admin-tab-content"></div>
        </div>
      </div>
    </section>`,
    extraScripts: ['/assets/js/admin.js'],
  })
);

// =========================================================================
// 10. 404 PAGE, SITEMAP, ROBOTS, MANIFEST, _HEADERS
// =========================================================================
writeFile(
  '404.html',
  renderLayout({
    title: 'Page Not Found | Rupraj Collection',
    description: 'The page you are looking for could not be found.',
    canonicalPath: '/404.html',
    noindex: true,
    bodyHtml: `<section class="section"><div class="container" style="text-align:center;max-width:560px;">
      <div style="font-size:3.5rem;color:var(--gold);margin-bottom:10px;">🪷</div>
      <h1 class="page-title">404 — Page Not Found</h1>
      <p style="color:var(--ink-muted);margin:0 0 24px;">That design or page may have moved. Explore all 51 handmade woolen rangolis in our shop!</p>
      <a href="/shop/" class="btn btn-primary btn-lg">Browse Collection</a>
    </div></section>`,
  })
);

const staticUrls = [
  { loc: '/', prio: '1.0', freq: 'weekly' },
  { loc: '/shop/', prio: '0.9', freq: 'daily' },
  { loc: '/about/', prio: '0.7', freq: 'monthly' },
  { loc: '/faq/', prio: '0.7', freq: 'monthly' },
  { loc: '/contact/', prio: '0.7', freq: 'monthly' },
  { loc: '/track-order/', prio: '0.5', freq: 'monthly' },
  { loc: '/shipping-policy/', prio: '0.4', freq: 'yearly' },
  { loc: '/refund-cancellation-policy/', prio: '0.4', freq: 'yearly' },
  { loc: '/privacy-policy/', prio: '0.4', freq: 'yearly' },
  { loc: '/terms-and-conditions/', prio: '0.4', freq: 'yearly' },
];

const sitemapEntries = [
  ...staticUrls.map(
    (u) => `  <url><loc>${SITE_URL}${u.loc}</loc><lastmod>${TODAY}</lastmod><changefreq>${u.freq}</changefreq><priority>${u.prio}</priority></url>`
  ),
  ...products.map(
    (p) =>
      `  <url><loc>${SITE_URL}/product/${p.slug}/</loc><lastmod>${TODAY}</lastmod><changefreq>weekly</changefreq><priority>0.8</priority>` +
      `<image:image><image:loc>${SITE_URL}${p.image}</image:loc><image:title>${esc(p.name.en)}</image:title></image:image></url>`
  ),
];

writeFile(
  'sitemap.xml',
  `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9" xmlns:image="http://www.google.com/schemas/sitemap-image/1.1">\n${sitemapEntries.join('\n')}\n</urlset>\n`
);

writeFile(
  'robots.txt',
  `User-agent: *\nAllow: /\nDisallow: /admin/\nDisallow: /api/\nDisallow: /invoice/\nDisallow: /cart/\nDisallow: /checkout/\n\nSitemap: ${SITE_URL}/sitemap.xml\n`
);

writeFile(
  'site.webmanifest',
  JSON.stringify(
    {
      name: 'Rupraj Collection — Woolen Rangoli',
      short_name: 'Rupraj',
      start_url: '/',
      display: 'standalone',
      background_color: '#FBF7F1',
      theme_color: '#6E1423',
      icons: [
        { src: '/assets/images/icon-192.png', sizes: '192x192', type: 'image/png' },
        { src: '/assets/images/icon-512.png', sizes: '512x512', type: 'image/png' },
      ],
    },
    null,
    2
  )
);

writeFile(
  '_headers',
  `/*
  X-Content-Type-Options: nosniff
  X-Frame-Options: DENY
  Referrer-Policy: strict-origin-when-cross-origin
  Permissions-Policy: camera=(), microphone=(), geolocation=()
  Strict-Transport-Security: max-age=31536000; includeSubDomains

/assets/images/*
  Cache-Control: public, max-age=31536000, immutable

/assets/css/*
  Cache-Control: public, max-age=31536000, immutable

/assets/js/*
  Cache-Control: public, max-age=31536000, immutable

/admin/*
  X-Robots-Tag: noindex, nofollow
  Cache-Control: no-store

/invoice/*
  X-Robots-Tag: noindex, nofollow
  Cache-Control: no-store

/cart/*
  X-Robots-Tag: noindex, nofollow

/checkout/*
  X-Robots-Tag: noindex, nofollow
`
);

console.log(`Built Rupraj Collection cleanly into dist/ (hash ${ver})`);
console.log(`- 1 Home + 1 Shop + ${products.length} Product pages + 10 Info/Policy/App pages + 404`);
console.log(`- sitemap.xml (${sitemapEntries.length} URLs), robots.txt, manifest, _headers`);
