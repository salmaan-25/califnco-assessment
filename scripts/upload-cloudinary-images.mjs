/**
 * Uploads all local product images in assets/products/<ID>.(png|jpg|webp)
 * to Cloudinary using automation/.env credentials, then writes the real
 * returned HTTPS secure_url values into scripts/products-data.mjs.
 *
 * Usage: node scripts/upload-cloudinary-images.mjs
 */
import crypto from 'node:crypto';
import fs from 'node:fs';
import path from 'node:path';
import { PRODUCTS } from './products-data.mjs';

function loadEnv(filePath) {
  const map = {};
  if (!fs.existsSync(filePath)) return map;
  for (const raw of fs.readFileSync(filePath, 'utf8').split(/\r?\n/)) {
    const line = raw.trim();
    if (!line || line.startsWith('#') || !line.includes('=')) continue;
    const idx = line.indexOf('=');
    const k = line.slice(0, idx).trim();
    let v = line.slice(idx + 1).trim();
    if (v.endsWith(',')) v = v.slice(0, -1).trim();
    if ((v.startsWith('"') && v.endsWith('"')) || (v.startsWith("'") && v.endsWith("'"))) {
      v = v.slice(1, -1).trim();
    }
    map[k] = v;
  }
  return map;
}

function findLocalImage(dir, id) {
  for (const ext of ['.png', '.jpg', '.jpeg', '.webp']) {
    const candidate = path.join(dir, `${id}${ext}`);
    if (fs.existsSync(candidate)) return candidate;
  }
  return null;
}

async function uploadToCloudinary(filePath, publicId, env) {
  const cloudName = env.CLOUDINARY_CLOUD_NAME;
  const apiKey = env.CLOUDINARY_API_KEY;
  const apiSecret = env.CLOUDINARY_API_SECRET;
  const folder = 'califnco/products';

  const timestamp = Math.floor(Date.now() / 1000);
  const sigBase = `folder=${folder}&overwrite=true&public_id=${publicId}&timestamp=${timestamp}${apiSecret}`;
  const signature = crypto.createHash('sha1').update(sigBase).digest('hex');

  const bytes = fs.readFileSync(filePath);
  const ext = path.extname(filePath).toLowerCase();
  const mime = ext === '.jpg' || ext === '.jpeg' ? 'image/jpeg' : ext === '.webp' ? 'image/webp' : 'image/png';

  const form = new FormData();
  form.append('file', new Blob([bytes], { type: mime }), path.basename(filePath));
  form.append('api_key', apiKey);
  form.append('timestamp', String(timestamp));
  form.append('signature', signature);
  form.append('folder', folder);
  form.append('public_id', publicId);
  form.append('overwrite', 'true');

  const res = await fetch(`https://api.cloudinary.com/v1_1/${cloudName}/image/upload`, {
    method: 'POST',
    body: form,
  });

  const data = await res.json();
  if (!res.ok || !data.secure_url) {
    throw new Error(data.error?.message || `Cloudinary HTTP ${res.status}`);
  }
  return data.secure_url;
}

async function main() {
  const env = { ...loadEnv(path.join(process.cwd(), 'automation', '.env')), ...process.env };
  if (!env.CLOUDINARY_CLOUD_NAME || !env.CLOUDINARY_API_KEY || !env.CLOUDINARY_API_SECRET) {
    throw new Error('Missing CLOUDINARY_CLOUD_NAME / API_KEY / API_SECRET in automation/.env');
  }

  const imgDir = path.join(process.cwd(), 'assets', 'products');
  if (!fs.existsSync(imgDir)) {
    throw new Error(`Image folder not found: ${imgDir}`);
  }

  const dataPath = path.join(process.cwd(), 'scripts', 'products-data.mjs');
  let source = fs.readFileSync(dataPath, 'utf8');

  let uploaded = 0;
  let skipped = 0;

  for (const p of PRODUCTS) {
    const file = findLocalImage(imgDir, p.id);
    if (!file) {
      skipped++;
      continue;
    }

    const url = await uploadToCloudinary(file, p.id.toLowerCase(), env);
    // Replace imageUrl for this exact product id line
    const pattern = new RegExp(`(id: '${p.id}'[\\s\\S]*?imageUrl: ')[^']*(')`);
    if (pattern.test(source)) {
      source = source.replace(pattern, `$1${url}$2`);
      uploaded++;
      console.log(`[UPLOADED] ${p.id} -> ${url}`);
    } else {
      console.log(`[WARN] Could not patch imageUrl for ${p.id} in products-data.mjs`);
    }
  }

  fs.writeFileSync(dataPath, source, 'utf8');
  console.log(`\nDone! Uploaded: ${uploaded}, Missing local file: ${skipped}`);
}

main().catch((err) => {
  console.error('Upload failed:', err.message);
  process.exit(1);
});
