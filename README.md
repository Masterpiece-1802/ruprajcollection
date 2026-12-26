# Rupraj Collection — Handmade Woolen Rangoli Store

Live production e-commerce storefront for **Rupraj Collection** (`Woolen Rangoli by Rupali`), handmade in **Nashik, Maharashtra, India**.

- **Live Storefront:** https://ruprajcollection.pages.dev
- **Admin Dashboard:** https://ruprajcollection.pages.dev/admin/ *(protected by `ADMIN_TOKEN`)*
- **Email:** ruprajcollection@gmail.com
- **Phone / WhatsApp:** +91 9403164798
- **Instagram:** [@rupraj_collection](https://www.instagram.com/rupraj_collection/)
- **Facebook:** [Rupraj Collection By Rupali](https://www.facebook.com/share/1AGU9yJCvZ/)
- **Developer:** [Rupraj](https://rupraj.co.in)

---

## Architecture (100% Free-Tier Hosting)

| Layer | Technology | Purpose |
| --- | --- | --- |
| **Storefront** | Static HTML, CSS, Zero-Dependency JS | 66 pages (Home, Shop, 51 Product pages, Policy/Info/App pages, 404) |
| **Languages** | Built-in `i18n.js` + `data/i18n.json` | Instant **English / हिन्दी / मराठी** toggle saved in `localStorage` |
| **SEO & Schema** | JSON-LD + Image Sitemap + GSC Meta | `Store`, `WebSite`, `Product` (51), `CollectionPage`/`ItemList`, `BreadcrumbList`, `FAQPage`, `AboutPage`, `ContactPage` |
| **Hosting & CDN** | **Cloudflare Pages** (Free) | Global CDN, automatic HTTPS, zero bandwidth fees |
| **Backend API** | **Cloudflare Pages Functions** (`/functions/api/*`) | Server-side order creation, price recalculation, Razorpay verification, webhooks, invoices, admin API |
| **Database** | **Cloudflare D1** (`rupraj-collection-db`) | Live product prices & stock, orders, line items, fiscal-year invoice counter, inquiries |
| **Payments** | **Razorpay Standard Checkout** (Web Crypto HMAC-SHA256) | UPI, Cards, NetBanking, Wallets — zero Node polyfills |

---

## Store Policies & Features

- **Catalog:** 51 authentic handmade woolen rangoli designs across 7 categories (*Lakshmi Pavle, Floral Rangolis, Diya & Corners, Umbra Patti Runners, Chaurang Covers, Puja & Thali Decor, Grand Centerpieces*), all images optimized to WebP (`800–1000 px` wide, strictly `< 200 KB`).
- **Delivery:** Estimated **15–20 days** across India. **FREE delivery on orders ₹999 & above**; flat **₹99** delivery below ₹999.
- **Security:** `POST /api/create-order` ignores any client-submitted prices/totals and recalculates everything strictly from D1 (`price_paise` + shipping). Payments are verified via constant-time `HMAC-SHA256(order_id + "|" + payment_id, RAZORPAY_KEY_SECRET)`.
- **Invoices:** Atomic sequential retail invoices (`RC/2026-27/0001`, …) accessible via HMAC-signed URLs (`/invoice/?order=...&token=...`) with clean A4 print / Save as PDF styling.
- **Returns & Refunds:** Strict **continuous, uncut 360° unboxing video proof** required within 48 hours of delivery for any damage/wrong-item claim; acknowledged via mandatory checkout checkbox.
- **Razorpay Verification Pages:** `/privacy-policy/`, `/terms-and-conditions/`, `/shipping-policy/`, `/refund-cancellation-policy/`, `/contact/`, `/about/`, `/faq/`.

---

## Project Structure

```text
├── data/
│   ├── products.json        # Single source of truth for the 51 catalog items (EN/HI/MR)
│   └── i18n.json            # Full UI translations (EN / HI / MR)
├── functions/api/           # Cloudflare Pages Functions (serverless backend)
│   ├── products.js          # GET live stock & prices
│   ├── create-order.js      # POST server-recalculated Razorpay order creation
│   ├── verify-payment.js    # POST HMAC-SHA256 signature verification + invoice + stock decrement
│   ├── razorpay-webhook.js  # POST webhook backup confirmation
│   ├── order-invoice.js     # GET HMAC-protected invoice data
│   ├── track-order.js       # POST customer order & invoice lookup
│   ├── inquiry.js           # POST custom/bulk inquiry form
│   └── admin/               # Bearer ADMIN_TOKEN protected endpoints (stats, products, orders, inquiries)
├── migrations/
│   ├── 0001_init.sql        # D1 database schema
│   └── 0002_seed_products.sql # Idempotent INSERT OR IGNORE seed for all 51 designs
├── public/
│   ├── favicon.svg
│   └── assets/              # Optimized WebP images, OG image, icons, CSS, JS
├── scripts/
│   ├── build.mjs            # Builds dist/ (66 HTML pages, image sitemap, robots, manifest, _headers)
│   ├── generate-seed.mjs    # Regenerates migrations/0002_seed_products.sql from data/products.json
│   └── verify.mjs           # Automated QA (images, pages, SEO schemas, sitemap, JS syntax, security)
├── server/utils.js          # Shared Web Crypto, validation, Razorpay REST, D1 atomic helpers
├── wrangler.toml            # Cloudflare Pages & D1 config (rupraj-collection-db)
└── LICENSE                  # Proprietary All Rights Reserved
```

---

## Production Configuration Reference

### Cloudflare D1 Database
- **Database name:** `rupraj-collection-db`
- **Binding name:** `DB` *(must remain uppercase `DB`)*
- **Database ID:** `8645624a-49a6-4973-97cb-897458acf24c`

### Required Encrypted Secrets (Cloudflare Pages → `ruprajcollection`)
Set these via `wrangler pages secret put <NAME> --project-name=ruprajcollection` or in the Cloudflare Dashboard (**Settings → Variables and Secrets**):

| Secret Name | Purpose |
| --- | --- |
| `RAZORPAY_KEY_ID` | Public key ID (`rzp_test_...` for testing, `rzp_live_...` for production) |
| `RAZORPAY_KEY_SECRET` | Matching Razorpay secret (**never commit or expose in frontend**) |
| `RAZORPAY_WEBHOOK_SECRET` | Shared secret for verifying Razorpay webhooks |
| `ADMIN_TOKEN` | Admin dashboard password for `/admin/` (**minimum 8 characters**) |
| `INVOICE_SIGNING_SECRET` | Secret key used to sign customer invoice URLs |

*(Optional email invoices: add `RESEND_API_KEY` and `RESEND_FROM` if you later connect a Resend sender domain.)*

### Razorpay Webhook Settings (Live Mode)
- **URL:** `https://ruprajcollection.pages.dev/api/razorpay-webhook`
- **Secret:** same value as `RAZORPAY_WEBHOOK_SECRET`
- **Events:** `payment.captured`, `order.paid`, `payment.failed`
- **Alert Email:** `ruprajcollection@gmail.com`

---

## Common Commands

```bash
# Build static site into dist/
npm run build

# Run full automated QA (images, pages, JSON-LD, sitemap, JS syntax, security invariants)
npm run verify

# Local development with local D1 + .dev.vars
cp .dev.vars.example .dev.vars   # fill in your test keys locally (gitignored)
npm run db:init:local
npm run dev

# Regenerate idempotent D1 seed SQL after editing data/products.json
npm run seed:sql

# Deploy latest build to Cloudflare Pages (ensure logged into ruprajcollection@gmail.com!)
npx wrangler whoami
npm run build && npm run verify && npx wrangler pages deploy dist --project-name=ruprajcollection --branch=main
```

> **Important:** Do **not** enable GitHub Pages — it cannot execute Cloudflare Pages Functions (`/api/*`) or D1. Always deploy via **Cloudflare Pages**.

---

## Google Search Console (SEO)
- Verification meta tag (`google-site-verification`) is built into all indexable pages.
- After deploying, click **Verify** in [Google Search Console](https://search.google.com/search-console) for URL prefix **`https://ruprajcollection.pages.dev/`**.
- Submit **`https://ruprajcollection.pages.dev/sitemap.xml`** under **Sitemaps** (includes all 61 URLs + Google Image tags for all 51 product photos).

---

## Managing Stock & Orders (`/admin/`)
1. Visit **https://ruprajcollection.pages.dev/admin/** and sign in with your `ADMIN_TOKEN` (8+ characters).
2. Filter by SKU/name/category, adjust stock counts or prices (unsaved edits persist while filtering), and click **Save** or **Save All Modified Rows**.
3. Under **Orders & Invoices**, open printable PDF invoices, update fulfillment status (`confirmed → crafting → packed → shipped → delivered`), enter courier tracking notes, send 1-click WhatsApp updates, or **Export Orders CSV**.
4. Review custom/bulk requests under **Custom Inquiries**.

---

## License
Copyright © 2026 **Rupraj Collection** (*Rupali Raju Shirsath*). All rights reserved. See [LICENSE](./LICENSE).
