/**
 * Generates the remaining clean, watermark-free studio product photos using
 * Cloudflare Workers AI (@cf/black-forest-labs/flux-1-schnell — free tier,
 * 10,000 neurons/day, NO credit card required!), uploads each straight to
 * Cloudinary, and patches scripts/products-data.mjs after every single image.
 *
 * Setup in automation/.env (no quotes!):
 *   CLOUDFLARE_ACCOUNT_ID=your_account_id
 *   CLOUDFLARE_API_TOKEN=your_workers_ai_token
 *
 * Usage:
 *   node scripts/generate-cloudflare-images.mjs
 */
import crypto from 'node:crypto';
import fs from 'node:fs';
import path from 'node:path';
import { PRODUCTS } from './products-data.mjs';

const SPECIFIC_PROMPTS = {
  'PUR-011': 'premium brushed stainless steel body RO+UV water purifier with metallic front panel and sleek chrome lever faucet',
  'PUR-012': 'eco-friendly matte white and sea-green accented high-recovery RO water purifier with slim modern profile',
  'DSP-001': 'sleek silver and black freestanding bottom-loading water dispenser with 3 metallic push taps and closed lower cabinet door',
  'DSP-002': 'classic white freestanding top-load water dispenser with empty blue bottle neck seat on top and 2 push taps',
  'DSP-003': 'compact white and sky-blue countertop tabletop hot and cold water dispenser with two push taps and removable drip tray',
  'DSP-004': 'modern bottleless plumbed-in office RO water dispenser tower in matte charcoal and stainless steel with clean small display',
  'DSP-005': 'heavy-duty commercial brushed stainless steel 60L water cooler floor unit with twin chrome push faucets and louvered vents',
  'DSP-006': 'luxury black tempered-glass-front floor standing water dispenser with touchless dispensing recess and subtle LED glow',
  'DSP-007': 'small portable white and chrome USB rechargeable automatic water pump mounted on a clear 20L water jar neck',
  'DSP-008': 'minimalist matte-white powder-coated metal floor stand rack for water dispenser jugs with anti-slip rubber feet',
  'DSP-009': 'sleek tall cylindrical white and brushed-silver 3-tap vertical water dispenser tower with stainless drip tray',
  'DSP-010': 'hygienic brushed stainless steel chilled water cooler with a visible foot-pedal lever at the base and splash guard',
  'PMP-002': 'compact silver and black silent 75 GPD domestic RO booster pump with rubber mounting feet and side water ports',
  'PMP-006': 'dual-head high-pressure silver and gray 150 GPD diaphragm booster pump for borewell RO systems',
  'PMP-007': 'small white and blue 12V DC mini inline water transfer utility pump with two hose barb nozzles and wire leads',
  'PMP-008': 'replacement black RO pump diaphragm head repair kit laid out neatly with molded triangular housing, rubber seal, and 3 chrome screws',
  'PMP-009': 'yellow and black automatic electronic water pump pressure controller box with small analog pressure gauge and brass unions',
  'PMP-010': 'heavy-duty commercial stainless steel and brass 500 GPD rotary vane RO feed pump with clamp collar',
  'FLT-001': 'pack of 4 white cylindrical 10-inch melt-blown polypropylene spun sediment water filter cartridges standing neatly together',
  'FLT-002': 'single white 10-inch inline activated carbon block water filter cartridge with blue end-caps and push-fit stem ports',
  'FLT-007': 'slim translucent pearl-white inline hollow-fiber UF membrane cartridge showing fine white vertical fibers inside',
  'FLT-008': 'oversized chunky white 20-inch jumbo spun sediment water filter cartridge standing upright with grooved outer surface',
  'FLT-009': 'neatly arranged 5-piece annual RO filter replacement kit with spun candle, pre-carbon, post-carbon, blue RO membrane, and white elbows',
  'FLT-010': 'transparent blue-tinted 10-inch external pre-filter sump housing bowl containing a white spun filter with wrench and bracket beside it',
  'FLT-011': 'vertical white granular activated carbon 10-inch filter cartridge with ribbed screw cap and black gasket ring',
  'FLT-012': 'thick heavy-duty blue 3012 commercial 300 GPD RO membrane element with stainless end collar and double O-rings',
  'SPR-001': 'small white and blue 24V DC RO inlet solenoid valve with copper terminal prongs and two quick-connect 1/4 inch ports',
  'SPR-002': 'sleek black sealed 24V SMPS power adapter brick with coiled power cord and dual wire leads',
  'SPR-006': 'white vertical RO tank auto float micro-switch sensor assembly with spherical float ball and short insulated wires',
  'SPR-007': 'polished chrome-plated solid brass 2-way water diverter inlet valve with blue quarter-turn lever handle and Teflon tape roll beside it',
  'SPR-008': 'sleek pocket-sized white and blue digital TDS water tester meter pen with clean LCD window and dark blue pouch beside it',
  'SPR-009': 'sturdy white cylindrical 1812 RO membrane pressure housing vessel with screw cap, black double O-rings, and elbow fittings beside it',
  'SPR-010': 'elegant brushed stainless steel 360-degree swivel gooseneck under-sink drinking water faucet with sleek lever handle and brass base mount',
};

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

async function generateWithCloudflare(prompt, accountId, apiToken) {
  const endpoint = `https://api.cloudflare.com/client/v4/accounts/${accountId}/ai/run/@cf/black-forest-labs/flux-1-schnell`;
  const res = await fetch(endpoint, {
    method: 'POST',
    headers: {
      Authorization: `Bearer ${apiToken}`,
      'Content-Type': 'application/json',
    },
    body: JSON.stringify({ prompt, steps: 4 }),
    signal: AbortSignal.timeout(45000),
  });

  const ct = res.headers.get('content-type') || '';
  if (!res.ok) {
    const txt = await res.text().catch(() => '');
    throw new Error(`Cloudflare HTTP ${res.status}: ${txt.slice(0, 200)}`);
  }

  if (ct.includes('application/json')) {
    const json = await res.json();
    const b64 = json?.result?.image;
    if (!b64) throw new Error(`Cloudflare JSON missing result.image: ${JSON.stringify(json).slice(0, 200)}`);
    return { buf: Buffer.from(b64, 'base64'), mime: 'image/jpeg', ext: '.jpg' };
  }

  const buf = Buffer.from(await res.arrayBuffer());
  if (buf.length < 4000) throw new Error(`Tiny image returned (${buf.length} bytes)`);
  const ext = ct.includes('png') ? '.png' : ct.includes('webp') ? '.webp' : '.jpg';
  return { buf, mime: ct.split(';')[0] || 'image/jpeg', ext };
}

async function uploadToCloudinary(buf, mime, filename, publicId, env) {
  const folder = 'califnco/products';
  const timestamp = Math.floor(Date.now() / 1000);
  const sigBase = `folder=${folder}&overwrite=true&public_id=${publicId}&timestamp=${timestamp}${env.CLOUDINARY_API_SECRET}`;
  const signature = crypto.createHash('sha1').update(sigBase).digest('hex');

  const form = new FormData();
  form.append('file', new Blob([buf], { type: mime }), filename);
  form.append('api_key', env.CLOUDINARY_API_KEY);
  form.append('timestamp', String(timestamp));
  form.append('signature', signature);
  form.append('folder', folder);
  form.append('public_id', publicId);
  form.append('overwrite', 'true');

  const res = await fetch(`https://api.cloudinary.com/v1_1/${env.CLOUDINARY_CLOUD_NAME}/image/upload`, {
    method: 'POST',
    body: form,
    signal: AbortSignal.timeout(30000),
  });
  const data = await res.json();
  if (!res.ok || !data.secure_url) throw new Error(data.error?.message || `Cloudinary HTTP ${res.status}`);
  return data.secure_url;
}

function patchProductUrl(dataPath, id, url) {
  const source = fs.readFileSync(dataPath, 'utf8');
  const pattern = new RegExp(`(id: '${id}'[\\s\\S]*?imageUrl: ')[^']*(')`);
  if (!pattern.test(source)) return false;
  fs.writeFileSync(dataPath, source.replace(pattern, `$1${url}$2`), 'utf8');
  return true;
}

async function main() {
  const env = { ...loadEnv(path.join(process.cwd(), 'automation', '.env')), ...process.env };
  const accountId = env.CLOUDFLARE_ACCOUNT_ID;
  const apiToken = env.CLOUDFLARE_API_TOKEN;
  if (!accountId || !apiToken) {
    throw new Error('Add CLOUDFLARE_ACCOUNT_ID and CLOUDFLARE_API_TOKEN to automation/.env (no quotes).');
  }
  if (!env.CLOUDINARY_CLOUD_NAME || !env.CLOUDINARY_API_KEY || !env.CLOUDINARY_API_SECRET) {
    throw new Error('Missing Cloudinary credentials in automation/.env');
  }

  const outDir = path.join(process.cwd(), 'assets', 'products');
  fs.mkdirSync(outDir, { recursive: true });
  const dataPath = path.join(process.cwd(), 'scripts', 'products-data.mjs');

  const pending = PRODUCTS.filter((p) => !p.imageUrl || !p.imageUrl.startsWith('https://res.cloudinary.com/'));
  console.log(`Cloudflare FLUX.1-schnell — Already live: ${PRODUCTS.length - pending.length} | Remaining: ${pending.length}`);

  let done = 0;
  let failed = 0;
  const queue = [...pending];

  async function worker() {
    while (queue.length > 0) {
      const p = queue.shift();
      const desc = SPECIFIC_PROMPTS[p.id] || p.name.replace(/^Califnco\s+/i, '');
      const prompt = `Studio e-commerce product photograph of a single ${desc}. Centered on a pure white seamless background, crisp soft studio lighting, subtle contact shadow, photorealistic commercial catalog photography, high detail. No text, no watermarks, no brand logos, no people.`;

      try {
        const gen = await generateWithCloudflare(prompt, accountId, apiToken);
        fs.writeFileSync(path.join(outDir, `${p.id}${gen.ext}`), gen.buf);
        const url = await uploadToCloudinary(gen.buf, gen.mime, `${p.id}${gen.ext}`, p.id.toLowerCase(), env);
        patchProductUrl(dataPath, p.id, url);
        done++;
        console.log(`[${done + failed}/${pending.length}] OK ${p.id} -> ${url}`);
      } catch (err) {
        failed++;
        console.error(`[${done + failed}/${pending.length}] FAIL ${p.id}: ${err.message}`);
      }
    }
  }

  await Promise.all([worker(), worker(), worker()]);
  console.log(`\nSummary: Uploaded ${done}, Failed ${failed}`);
  if (failed > 0) process.exitCode = 1;
}

main().catch((err) => {
  console.error('Fatal:', err.message);
  process.exit(1);
});
