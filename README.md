# Rupraj Collection — Handmade Woolen Rangoli Store

Production-ready, **free-to-host** e-commerce storefront for **ruprajcollection.in** built with:
- **Frontend:** Static HTML + Boutique CSS + Zero-Dependency JS (instant **EN / हिन्दी / मराठी** language toggle, full SEO, JSON-LD `Product`, `BreadcrumbList`, `FAQPage`, `Store`, and `WebSite` schemas, `sitemap.xml`, `robots.txt`).
- **Hosting & CDN:** **Cloudflare Pages** (Free tier — unlimited bandwidth, global CDN, free SSL).
- **Backend API:** **Cloudflare Pages Functions** (`/functions/api/*` — Free tier: 100k requests/day).
- **Database:** **Cloudflare D1** SQLite (Free tier) for live stock, prices, orders, numbered invoices, and custom inquiries.
- **Payments:** **Razorpay** (UPI, Cards, NetBanking, Wallets) with **strict server-side price recalculation**, HMAC signature verification, webhook backup, and automatic stock decrement.
- **Admin Dashboard:** `/admin/` to edit stock & prices for all 51 items, view paid orders, open/print PDF invoices, update courier tracking, send 1-click WhatsApp updates, and export CSV.

---

## Beginner Step-by-Step Setup & Go-Live Guide

### Step 1: Test Locally (Right Now)
1. Install **Wrangler** (optional — `npx wrangler` works automatically):
   ```bash
   cd "/Users/mohit/Documents/rupraj collection"
   cp .dev.vars.example .dev.vars
   ```
2. Open `.dev.vars` and fill in:
   - `RAZORPAY_KEY_ID` (your Razorpay **Test** key starting with `rzp_test_...`)
   - `RAZORPAY_KEY_SECRET` (your Razorpay Test secret)
   - `ADMIN_TOKEN` (pick any strong password to unlock `/admin/`)
   - `INVOICE_SIGNING_SECRET` (pick any long random text)
3. Initialize your local free D1 database and seed all 51 products:
   ```bash
   npm run db:init:local
   ```
4. Start the local server (builds site + runs Functions + local D1):
   ```bash
   npm run dev
   ```
5. Open:
   - Storefront: `http://localhost:8788`
   - Admin Panel: `http://localhost:8788/admin/`

> Note: Never commit `.dev.vars` to GitHub — it is already listed in `.gitignore`.

---

### Step 2: Create & Push to GitHub (`Masterpiece-1802/ruprajcollection`)
1. Go to **https://github.com/new** while logged into `Masterpiece-1802`.
2. Repository name: **`ruprajcollection`**
3. Keep it **Private** (recommended) or Public. **Do NOT** check "Add README" or ".gitignore".
4. Click **Create repository**.
5. Run these commands in Terminal:
   ```bash
   cd "/Users/mohit/Documents/rupraj collection"
   git init -b main
   git add .
   git commit -m "Initial production storefront for Rupraj Collection"
   git remote add origin https://github.com/Masterpiece-1802/ruprajcollection.git
   git push -u origin main
   ```

---

### Step 3: Create Free Cloudflare D1 Database
1. Create a free account at **https://dash.cloudflare.com**.
2. In Terminal, sign in:
   ```bash
   npx wrangler login
   ```
3. Create the database:
   ```bash
   npx wrangler d1 create rupraj-collection-db
   ```
4. Copy the `database_id` printed in your terminal and paste it into **`wrangler.toml`** replacing `00000000-0000-0000-0000-000000000000`.
5. Run the database schema and seed all 51 handmade items:
   ```bash
   npm run db:init:remote
   ```
6. Commit & push the updated `wrangler.toml`:
   ```bash
   git add wrangler.toml
   git commit -m "Link Cloudflare D1 database ID"
   git push
   ```

---

### Step 4: Deploy on Cloudflare Pages (Free)
1. In Cloudflare Dashboard → **Workers & Pages** → **Create** → **Pages** → **Connect to Git**.
2. Select **`Masterpiece-1802/ruprajcollection`**.
3. Use these exact build settings:
   - **Production branch:** `main`
   - **Framework preset:** `None`
   - **Build command:** `npm run build`
   - **Build output directory:** `dist`
4. Click **Save and Deploy**.
5. After deployment, open your Pages project → **Settings** → **Bindings** → **Add**:
   - **Variable name:** `DB`
   - **Type:** D1 database
   - **D1 database:** `rupraj-collection-db`
6. Open **Settings** → **Variables and Secrets** → Add **Encrypted Secrets**:
   - `RAZORPAY_KEY_ID` = `rzp_test_...` (replace with `rzp_live_...` after KYC!)
   - `RAZORPAY_KEY_SECRET` = your matching secret
   - `RAZORPAY_WEBHOOK_SECRET` = random secret matching Razorpay webhook settings
   - `ADMIN_TOKEN` = strong admin password for `/admin/`
   - `INVOICE_SIGNING_SECRET` = long random secret
7. Click **Deployments** → **Retry deployment** (so bindings & secrets become live!).

---

### Step 5: Connect Your GoDaddy Domain (`ruprajcollection.in`)
1. In Cloudflare Pages project → **Custom domains** → **Set up a custom domain**.
2. Enter **`ruprajcollection.in`** (and optionally **`www.ruprajcollection.in`**).
3. **Easiest & recommended method:** Move DNS to Cloudflare (free):
   - In Cloudflare Home → **Add a domain** → `ruprajcollection.in` → Free plan.
   - Cloudflare gives you **2 nameservers** (e.g. `xxx.ns.cloudflare.com`).
   - Open **GoDaddy** → My Products → `ruprajcollection.in` → **DNS** → **Nameservers** → **Change Nameservers** → paste the 2 Cloudflare nameservers → Save.
   - Once Active (usually 15–60 min), Cloudflare auto-enables free HTTPS/SSL!

---

### Step 6: Razorpay Verification & Webhook Setup
All required pages for Razorpay website verification are already live and linked in the footer:
- Privacy Policy: `/privacy-policy/`
- Terms & Conditions: `/terms-and-conditions/`
- Shipping & Delivery Policy (15–20 days, ₹99 / free ₹999+): `/shipping-policy/`
- Returns, Refunds & Cancellation Policy (strict unboxing video proof): `/refund-cancellation-policy/`
- Contact Us (with full Nashik address, phone & email): `/contact/`
- About / Our Story: `/about/`

After Razorpay approves live mode:
1. In Razorpay Dashboard → **Settings** → **Webhooks** → **Add New Webhook**:
   - **URL:** `https://ruprajcollection.in/api/razorpay-webhook`
   - **Secret:** same value as `RAZORPAY_WEBHOOK_SECRET` in Cloudflare
   - **Events:** `payment.captured`, `order.paid`, `payment.failed`
2. Replace `RAZORPAY_KEY_ID` and `RAZORPAY_KEY_SECRET` in Cloudflare with your **Live** keys, then trigger a redeploy.

---

### Step 7: Managing Stock, Prices & Orders (`/admin/`)
1. Visit **`https://ruprajcollection.in/admin/`**.
2. Sign in with your `ADMIN_TOKEN` password.
3. Update stock count (or price / active toggle) for any of the 51 designs and click **Save** (or **Save All Modified Rows**). Changes appear immediately on the storefront AND are strictly enforced during checkout!
4. Check paid orders, open/print PDF **Invoices**, update fulfillment status (`confirmed → crafting → packed → shipped → delivered`), enter courier tracking notes, click **WhatsApp ↗** to message customers in one click, or **Export Orders CSV**.

---

### Helpful Scripts
- `npm run build` — Rebuilds static site into `dist/`.
- `npm run seed:sql` — Regenerates `migrations/0002_seed_products.sql` (uses `INSERT OR IGNORE` so live stock is never overwritten).
- `npm run verify` — Checks all 51 pages, image sizes (<200 KB & 800–1200 px wide), JSON-LD schemas, and JS syntax.
