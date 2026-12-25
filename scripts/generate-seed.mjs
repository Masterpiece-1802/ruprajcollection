import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const products = JSON.parse(fs.readFileSync(path.join(ROOT, 'data/products.json'), 'utf8'));

const esc = (s) => String(s ?? '').replace(/'/g, "''");

const lines = [
  '-- Auto-generated from data/products.json via `npm run seed:sql`',
  '-- Uses INSERT OR IGNORE so re-running NEVER overwrites live stock edits made in /admin!',
  '',
];

for (const p of products) {
  lines.push(
    `INSERT OR IGNORE INTO products (id, sku, slug, name_en, name_hi, name_mr, category, unit, size_label, price_paise, stock, is_active, image_path, sort_order) VALUES (` +
      `'${esc(p.id)}', '${esc(p.sku)}', '${esc(p.slug)}', '${esc(p.name.en)}', '${esc(p.name.hi)}', '${esc(p.name.mr)}', ` +
      `'${esc(p.category)}', '${esc(p.unit)}', '${esc(p.size.en)}', ${p.price * 100}, ${p.defaultStock}, 1, '${esc(p.image)}', ${p.sortOrder}` +
      `);`
  );
}

lines.push('');
const outPath = path.join(ROOT, 'migrations/0002_seed_products.sql');
fs.writeFileSync(outPath, lines.join('\n'), 'utf8');
console.log(`Wrote ${products.length} idempotent product seed rows to ${outPath}`);
