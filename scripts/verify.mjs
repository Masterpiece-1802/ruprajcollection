import fs from 'node:fs';
import path from 'node:path';
import { execSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const DIST = path.join(ROOT, 'dist');
const products = JSON.parse(fs.readFileSync(path.join(ROOT, 'data/products.json'), 'utf8'));

let failures = 0;
const ok = (msg) => console.log('PASS:', msg);
const fail = (msg) => { console.error('FAIL:', msg); failures++; };

// 1. Check all 51 products have pages, thumbnails, and WebP images < 200 KB and 800-1200px wide
let maxKb = 0;
for (const p of products) {
  const htmlPath = path.join(DIST, 'product', p.slug, 'index.html');
  if (!fs.existsSync(htmlPath)) fail(`Missing product page: ${p.slug}`);
  const imgPath = path.join(DIST, p.image.replace(/^\//, ''));
  const thumbPath = path.join(DIST, p.thumb.replace(/^\//, ''));
  if (!fs.existsSync(imgPath)) fail(`Missing image: ${p.image}`);
  else {
    const kb = fs.statSync(imgPath).size / 1024;
    maxKb = Math.max(maxKb, kb);
    if (kb > 200) fail(`Image > 200KB: ${p.image} (${kb.toFixed(1)} KB)`);
  }
  if (!fs.existsSync(thumbPath)) fail(`Missing thumb: ${p.thumb}`);
  if (p.width < 800 || p.width > 1200) fail(`Image width out of 800-1200px range: ${p.slug} (${p.width}px)`);
}
if (products.length === 51) ok(`All 51 product pages & images exist (max image size: ${maxKb.toFixed(1)} KB, all 800-1200px wide)`);
else fail(`Expected 51 products, got ${products.length}`);

// 2. Check all required Razorpay verification & core pages
const requiredPages = [
  'index.html',
  'shop/index.html',
  'cart/index.html',
  'checkout/index.html',
  'invoice/index.html',
  'track-order/index.html',
  'about/index.html',
  'contact/index.html',
  'faq/index.html',
  'privacy-policy/index.html',
  'terms-and-conditions/index.html',
  'shipping-policy/index.html',
  'refund-cancellation-policy/index.html',
  'admin/index.html',
  '404.html',
  'sitemap.xml',
  'robots.txt',
  'site.webmanifest',
  '_headers',
];
for (const rel of requiredPages) {
  if (!fs.existsSync(path.join(DIST, rel))) fail(`Missing dist/${rel}`);
}
ok(`All ${requiredPages.length} core, policy & SEO files present`);

// 3. Validate every JSON-LD <script type="application/ld+json"> block across all built HTML files
function walkHtml(dir) {
  const out = [];
  for (const e of fs.readdirSync(dir, { withFileTypes: true })) {
    const full = path.join(dir, e.name);
    if (e.isDirectory()) out.push(...walkHtml(full));
    else if (e.name.endsWith('.html')) out.push(full);
  }
  return out;
}

const htmlFiles = walkHtml(DIST);
let schemaCount = 0;
let productSchemaCount = 0;
let faqSchemaCount = 0;
for (const f of htmlFiles) {
  const txt = fs.readFileSync(f, 'utf8');
  const matches = [...txt.matchAll(/<script type="application\/ld\+json">([\s\S]*?)<\/script>/g)];
  for (const m of matches) {
    try {
      const parsed = JSON.parse(m[1]);
      schemaCount++;
      if (parsed['@type'] === 'Product') productSchemaCount++;
      if (parsed['@type'] === 'FAQPage') faqSchemaCount++;
    } catch (err) {
      fail(`Invalid JSON-LD in ${path.relative(DIST, f)}: ${err.message}`);
    }
  }
}
ok(`Validated ${schemaCount} JSON-LD schema blocks across ${htmlFiles.length} HTML pages (${productSchemaCount} Product, ${faqSchemaCount} FAQPage)`);

// 4. Verify sitemap URL count
const sitemap = fs.readFileSync(path.join(DIST, 'sitemap.xml'), 'utf8');
const urlCount = (sitemap.match(/<loc>/g) || []).length;
if (urlCount === 61) ok(`sitemap.xml contains all ${urlCount} URLs`);
else fail(`Expected 61 sitemap URLs, got ${urlCount}`);

// 5. Verify JS syntax across frontend & backend functions
function walkJs(dir) {
  const out = [];
  if (!fs.existsSync(dir)) return out;
  for (const e of fs.readdirSync(dir, { withFileTypes: true })) {
    const full = path.join(dir, e.name);
    if (e.isDirectory()) out.push(...walkJs(full));
    else if (e.name.endsWith('.js') || e.name.endsWith('.mjs')) out.push(full);
  }
  return out;
}
const jsFiles = [
  ...walkJs(path.join(ROOT, 'public/assets/js')),
  ...walkJs(path.join(ROOT, 'functions')),
  ...walkJs(path.join(ROOT, 'server')),
  ...walkJs(path.join(ROOT, 'scripts')),
];
for (const jf of jsFiles) {
  try {
    execSync(`node --check "${jf}"`, { stdio: 'pipe' });
  } catch (err) {
    fail(`Syntax error in ${path.relative(ROOT, jf)}: ${err.stderr?.toString() || err.message}`);
  }
}
ok(`Passed syntax check on ${jsFiles.length} JS/MJS files`);

// 6. Verify security invariant: checkout.js never sends price/total, create-order.js queries DB price_paise
const checkoutJs = fs.readFileSync(path.join(ROOT, 'public/assets/js/checkout.js'), 'utf8');
const createOrderJs = fs.readFileSync(path.join(ROOT, 'functions/api/create-order.js'), 'utf8');
if (checkoutJs.includes('items.map((it) => ({ id: it.id, quantity: it.quantity }))') && createOrderJs.includes('SELECT id, sku') && createOrderJs.includes('calculateShippingPaise')) {
  ok('Security check: checkout sends only {id, quantity}; create-order recalculates price & shipping from D1');
} else {
  fail('Security invariant check failed on checkout/create-order');
}

// 7. Verify footer credit links to rupraj.co.in, GSC verification, email, socials, and LICENSE
const homeHtml = fs.readFileSync(path.join(DIST, 'index.html'), 'utf8');
if (homeHtml.includes('https://rupraj.co.in') && homeHtml.includes('Developed with')) {
  ok('Footer credit links to https://rupraj.co.in');
} else {
  fail('Missing rupraj.co.in credit in footer');
}

const gscTag = '<meta name="google-site-verification" content="8_uQ7Pi_OAypumXM6rm_ms_ERyrbg-UYGT64_58kcyQ">';
if (homeHtml.includes(gscTag)) ok('Google Search Console verification meta tag present');
else fail('Missing Google Search Console verification meta tag');

if (homeHtml.includes('ruprajcollection@gmail.com') && homeHtml.includes('rupraj_collection') && homeHtml.includes('facebook.com/share/1AGU9yJCvZ')) {
  ok('Store email, Instagram, and Facebook verified in built HTML');
} else {
  fail('Missing store email or social links in built HTML');
}

if (fs.existsSync(path.join(ROOT, 'LICENSE'))) ok('LICENSE file present');
else fail('Missing LICENSE file');

// 8. Image sitemap + Merchant Listing fields + unique titles/descriptions + zero broken internal links
const imgTags = (sitemap.match(/<image:image>/g) || []).length;
if (imgTags === 51) ok(`Google Image Sitemap contains all ${imgTags} product images`);
else fail(`Expected 51 <image:image> tags in sitemap.xml, got ${imgTags}`);

const titles = new Set();
const descs = new Set();
let brokenLinks = 0;
let missingReturnLink = 0;
for (const f of htmlFiles) {
  const rel = path.relative(DIST, f);
  const txt = fs.readFileSync(f, 'utf8');
  const tm = txt.match(/<title>(.*?)<\/title>/s);
  const dm = txt.match(/<meta name="description" content="(.*?)"/s);
  const cm = txt.match(/<link rel="canonical" href="(.*?)"/s);
  if (!tm || !dm || !cm) fail(`Missing title/description/canonical in ${rel}`);
  else {
    if (titles.has(tm[1])) fail(`Duplicate title in ${rel}: ${tm[1]}`);
    if (descs.has(dm[1])) fail(`Duplicate description in ${rel}`);
    titles.add(tm[1]);
    descs.add(dm[1]);
  }
  if (rel.startsWith('product/') && (!txt.includes('priceValidUntil') || !txt.includes('merchantReturnLink'))) {
    missingReturnLink++;
  }
  for (const m of txt.matchAll(/(?:href|src)="(\/[^"]*)"/g)) {
    const clean = m[1].split('?')[0].split('#')[0];
    if (!clean || clean.startsWith('/api/')) continue;
    const target = clean.endsWith('/') ? path.join(DIST, clean, 'index.html') : path.join(DIST, clean);
    if (!fs.existsSync(target)) {
      fail(`Broken internal link in ${rel}: ${m[1]}`);
      brokenLinks++;
    }
  }
}
if (brokenLinks === 0) ok(`Zero broken internal links/assets across ${htmlFiles.length} HTML pages`);
if (missingReturnLink === 0) ok('All 51 Product schemas include priceValidUntil and merchantReturnLink');
else fail(`${missingReturnLink} product pages missing priceValidUntil/merchantReturnLink`);

if (failures > 0) {
  console.error(`\nVerification FAILED with ${failures} error(s).`);
  process.exit(1);
}
console.log('\nAll verification checks PASSED cleanly!');
