/**
 * Verifies every product imageUrl in scripts/products-data.mjs returns HTTP 200
 * with an image/* content-type and flags any missing or duplicate URLs.
 *
 * Usage: node scripts/verify-images.mjs
 */
import { PRODUCTS } from './products-data.mjs';

async function main() {
  const seen = new Map();
  let missing = 0;
  let duplicates = 0;
  let broken = 0;

  for (const p of PRODUCTS) {
    if (!p.imageUrl || !p.imageUrl.startsWith('https://')) {
      console.log(`[MISSING] ${p.id} — ${p.name}`);
      missing++;
      continue;
    }

    if (seen.has(p.imageUrl)) {
      console.log(`[DUP]     ${p.id} duplicates ${seen.get(p.imageUrl)}`);
      duplicates++;
    } else {
      seen.set(p.imageUrl, p.id);
    }

    try {
      const res = await fetch(p.imageUrl, { method: 'HEAD' });
      const ct = res.headers.get('content-type') || '';
      if (!res.ok || !ct.startsWith('image/')) {
        console.log(`[BROKEN]  ${p.id} (${res.status}, ${ct}) ${p.imageUrl}`);
        broken++;
      } else {
        console.log(`[OK]      ${p.id} (${ct})`);
      }
    } catch (err) {
      console.log(`[ERROR]   ${p.id} ${err.message}`);
      broken++;
    }
  }

  console.log('\n--- Summary ---');
  console.log(`Total products: ${PRODUCTS.length}`);
  console.log(`Missing URLs:   ${missing}`);
  console.log(`Duplicates:     ${duplicates}`);
  console.log(`Broken URLs:    ${broken}`);

  if (missing > 0 || broken > 0) {
    process.exitCode = 1;
  }
}

main();
