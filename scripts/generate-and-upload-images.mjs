/**
 * Generates clean, white-background studio product photos for all 54 Califnco
 * catalog products using the official Hugging Face FLUX.1-schnell ZeroGPU Space
 * Gradio API (works free with HF_TOKEN — no credit card required!),
 * uploads each image directly to Cloudinary, and patches the real HTTPS
 * secure_url into scripts/products-data.mjs after every single image.
 *
 * Fully resumable: skips any product already having a res.cloudinary.com URL.
 *
 * Usage:
 *   node scripts/generate-and-upload-images.mjs
 *   node scripts/generate-and-upload-images.mjs --limit=5
 */
import crypto from 'node:crypto';
import fs from 'node:fs';
import path from 'node:path';
import { PRODUCTS } from './products-data.mjs';

const SPACE_BASE = 'https://black-forest-labs-flux-1-schnell.hf.space';

const SPECIFIC_PROMPTS = {
  'PUR-002': 'modern pearl-white and silver wall-mounted alkaline RO water purifier with 12L slim vertical tank and clear water-level window',
  'PUR-003': 'compact under-sink RO water purifier cabinet unit with brushed stainless steel gooseneck drinking faucet displayed beside it',
  'PUR-004': 'minimalist translucent blue and white countertop UV+UF gravity water purifier with 7L clear chamber and chrome tap',
  'PUR-005': 'modern matte black and rose-copper accented wall-mounted RO+UV water purifier with cylindrical pre-filter unit beside it',
  'PUR-006': 'commercial stainless steel skid-mounted 50 LPH RO water purification plant with two blue membrane housings and analog pressure gauge',
  'PUR-007': 'compact plug-and-play white countertop RO water purifier with removable clear glass carafe pitcher and top touch panel',
  'PUR-008': 'heavy-duty wall-mounted institutional white and steel 25 LPH RO purifier with dual top housings and pressure dial',
  'PUR-009': 'futuristic glossy white smart RO water purifier with sleek glowing cyan indicator bar on front and chrome push tap',
  'PUR-010': 'compact glossy white and teal value RO+MF water purifier with rounded body and simple blue indicator LED',
  'PUR-011': 'premium brushed stainless steel RO+UV water purifier with metallic front panel and sleek chrome lever faucet',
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
  'PMP-001': 'heavy-duty black 24V DC 100 GPD RO diaphragm booster pump with cylindrical motor body, metal mounting plate, and side ports',
  'PMP-002': 'compact silver and black silent 75 GPD domestic RO booster pump with rubber mounting feet and side water ports',
  'PMP-003': 'industrial dark-blue commercial 300 GPD RO booster pump with heavy cast pump head and finned motor housing',
  'PMP-004': 'compact metallic blue 0.5 HP domestic self-priming water pressure booster pump with brass inlet flange and top control cap',
  'PMP-005': 'robust matte-black industrial 400 GPD continuous-duty RO membrane feed pump with steel mounting base and threaded ports',
  'PMP-006': 'dual-head high-pressure silver and gray 150 GPD diaphragm booster pump for borewell RO systems',
  'PMP-007': 'small white and blue 12V DC mini inline water transfer utility pump with two hose barb nozzles and wire leads',
  'PMP-008': 'replacement black RO pump diaphragm head repair kit laid out neatly with molded triangular housing, rubber seal, and 3 chrome screws',
  'PMP-009': 'yellow and black automatic electronic water pump pressure controller box with small analog pressure gauge and brass unions',
  'PMP-010': 'heavy-duty commercial stainless steel and brass 500 GPD rotary vane RO feed pump with clamp collar',
  'FLT-001': 'pack of 4 white cylindrical 10-inch melt-blown polypropylene spun sediment water filter cartridges standing neatly together',
  'FLT-002': 'single white 10-inch inline activated carbon block water filter cartridge with blue end-caps and push-fit stem ports',
  'FLT-003': 'blue-wrapped domestic 80 GPD reverse osmosis membrane cylinder showing white center core tube and rubber brine seal O-ring',
  'FLT-004': 'metallic-teal wrapped 100 GPD high-flow RO membrane cylinder with spiral wound edges and dual black O-rings',
  'FLT-005': 'translucent white inline alkaline mineralizer water filter cartridge revealing natural white and beige mineral ceramic balls inside',
  'FLT-006': 'sleek metallic copper-colored inline copper-zinc infusion water filter cartridge with white push-fit caps',
  'FLT-007': 'slim translucent pearl-white inline hollow-fiber UF membrane cartridge showing fine white vertical fibers inside',
  'FLT-008': 'oversized chunky white 20-inch jumbo spun sediment water filter cartridge standing upright with grooved outer surface',
  'FLT-009': 'neatly arranged 5-piece annual RO filter replacement kit with spun candle, pre-carbon, post-carbon, blue RO membrane, and white elbows',
  'FLT-010': 'transparent blue-tinted 10-inch external pre-filter sump housing bowl containing a white spun filter with wrench and bracket beside it',
  'FLT-011': 'vertical white granular activated carbon 10-inch filter cartridge with ribbed screw cap and black gasket ring',
  'FLT-012': 'thick heavy-duty blue 3012 commercial 300 GPD RO membrane element with stainless end collar and double O-rings',
  'SPR-001': 'small white and blue 24V DC RO inlet solenoid valve with copper terminal prongs and two quick-connect 1/4 inch ports',
  'SPR-002': 'sleek black sealed 24V SMPS power adapter brick with coiled power cord and dual wire leads',
  'SPR-003': 'glass cylindrical 11W UV-C germicidal quartz lamp tube lying beside a compact black electronic ballast choke adapter',
  'SPR-004': 'pack of 5 small white inline cylindrical capillary flow restrictors arranged neatly with subtle blue collars',
  'SPR-005': 'neatly coiled roll of translucent white 1/4-inch food-grade LLDPE water purifier tubing',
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

function buildPrompt(product) {
  const desc = SPECIFIC_PROMPTS[product.id] || product.name.replace(/^Califnco\s+/i, '');
  return `Studio e-commerce product photograph of a single ${desc}. Centered on a pure white seamless background, soft natural studio lighting, subtle contact shadow, photorealistic commercial catalog style, high detail. No text, no watermarks, no brand logos, no people.`;
}

const SPACES = [
  {
    name: 'sana-1.6b',
    base: 'https://efficient-large-model-sanasprint.hf.space',
    endpoint: '/infer',
    useAuth: false,
    buildData: (prompt, seed) => [prompt, '1.6B', seed, false, 768, 768, 4.5, 2],
  },
  {
    name: 'flux-merged',
    base: 'https://multimodalart-flux-1-merged.hf.space',
    endpoint: '/infer',
    useAuth: false,
    buildData: (prompt, seed) => [prompt, seed, false, 768, 768, 3.5, 6],
  },
  {
    name: 'flux-schnell',
    base: 'https://black-forest-labs-flux-1-schnell.hf.space',
    endpoint: '/infer',
    useAuth: false,
    buildData: (prompt, seed) => [prompt, seed, false, 768, 768, 4],
  },
  {
    name: 'z-image-turbo',
    base: 'https://tongyi-mai-z-image-turbo.hf.space',
    endpoint: '/generate',
    useAuth: false,
    buildData: (prompt, seed) => [prompt, '768x768 ( 1:1 )', seed, 6, 3, false, []],
  },
];

async function generateViaSpace(space, prompt, hfToken, seed) {
  const headers = { 'Content-Type': 'application/json' };
  if (space.useAuth && hfToken) headers.Authorization = `Bearer ${hfToken}`;

  const callRes = await fetch(`${space.base}/gradio_api/call${space.endpoint}`, {
    method: 'POST',
    headers,
    body: JSON.stringify({ data: space.buildData(prompt, seed) }),
    signal: AbortSignal.timeout(25000),
  });
  if (!callRes.ok) {
    const errText = await callRes.text().catch(() => '');
    throw new Error(`${space.name} call HTTP ${callRes.status}: ${errText.slice(0, 120)}`);
  }
  const { event_id: eventId } = await callRes.json();
  if (!eventId) throw new Error(`${space.name} did not return event_id`);

  const sseRes = await fetch(`${space.base}/gradio_api/call${space.endpoint}/${eventId}`, {
    headers: space.useAuth && hfToken ? { Authorization: `Bearer ${hfToken}` } : {},
    signal: AbortSignal.timeout(70000),
  });
  const sseText = await sseRes.text();
  const dataMatch = sseText.match(/event:\s*complete\s*\ndata:\s*(.+)/);
  if (!dataMatch) {
    throw new Error(`${space.name} SSE: ${sseText.slice(0, 140).replace(/\n/g, ' ')}`);
  }
  const payload = JSON.parse(dataMatch[1]);
  const fileUrl =
    payload?.[0]?.url ||
    (Array.isArray(payload?.[0]) ? payload[0][0]?.image?.url : undefined);
  if (!fileUrl) throw new Error(`${space.name} missing image URL`);

  const imgRes = await fetch(fileUrl, { signal: AbortSignal.timeout(30000) });
  if (!imgRes.ok) throw new Error(`${space.name} fetch HTTP ${imgRes.status}`);
  const ct = imgRes.headers.get('content-type') || 'image/webp';
  const buf = Buffer.from(await imgRes.arrayBuffer());
  if (buf.length < 1500) throw new Error(`${space.name} tiny image (${buf.length} bytes)`);
  const ext = ct.includes('png') ? '.png' : ct.includes('jpeg') || ct.includes('jpg') ? '.jpg' : '.webp';
  return { buf, mime: ct.split(';')[0], ext, provider: space.name };
}

async function generateWithFallback(prompt, hfToken, seed, startIdx) {
  let lastErr = null;
  for (let i = 0; i < SPACES.length; i++) {
    const space = SPACES[(startIdx + i) % SPACES.length];
    try {
      return await generateViaSpace(space, prompt, hfToken, seed + i);
    } catch (err) {
      lastErr = err;
    }
  }
  throw lastErr || new Error('All image Spaces failed');
}

async function uploadToCloudinary(buf, mime, filename, publicId, env) {
  const cloudName = env.CLOUDINARY_CLOUD_NAME;
  const apiKey = env.CLOUDINARY_API_KEY;
  const apiSecret = env.CLOUDINARY_API_SECRET;
  const folder = 'califnco/products';
  const timestamp = Math.floor(Date.now() / 1000);
  const sigBase = `folder=${folder}&overwrite=true&public_id=${publicId}&timestamp=${timestamp}${apiSecret}`;
  const signature = crypto.createHash('sha1').update(sigBase).digest('hex');

  const form = new FormData();
  form.append('file', new Blob([buf], { type: mime }), filename);
  form.append('api_key', apiKey);
  form.append('timestamp', String(timestamp));
  form.append('signature', signature);
  form.append('folder', folder);
  form.append('public_id', publicId);
  form.append('overwrite', 'true');

  const res = await fetch(`https://api.cloudinary.com/v1_1/${cloudName}/image/upload`, {
    method: 'POST',
    body: form,
    signal: AbortSignal.timeout(30000),
  });
  const data = await res.json();
  if (!res.ok || !data.secure_url) {
    throw new Error(data.error?.message || `Cloudinary HTTP ${res.status}`);
  }
  return data.secure_url;
}

function findExistingLocal(dir, id) {
  for (const ext of ['.jpg', '.jpeg', '.png', '.webp']) {
    const p = path.join(dir, `${id}${ext}`);
    if (fs.existsSync(p) && fs.statSync(p).size > 4000) {
      const mime = ext === '.png' ? 'image/png' : ext === '.webp' ? 'image/webp' : 'image/jpeg';
      return { path: p, ext, mime };
    }
  }
  return null;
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
  const hfToken = env.HF_TOKEN && !env.HF_TOKEN.includes('xxxx') ? env.HF_TOKEN : '';
  if (!env.CLOUDINARY_CLOUD_NAME || !env.CLOUDINARY_API_KEY || !env.CLOUDINARY_API_SECRET) {
    throw new Error('Missing Cloudinary keys in automation/.env');
  }

  const outDir = path.join(process.cwd(), 'assets', 'products');
  fs.mkdirSync(outDir, { recursive: true });
  const dataPath = path.join(process.cwd(), 'scripts', 'products-data.mjs');

  const allPending = PRODUCTS.filter(
    (p) => !p.imageUrl || !p.imageUrl.startsWith('https://res.cloudinary.com/'),
  );
  const limitArg = process.argv.find((a) => a.startsWith('--limit='));
  const limit = limitArg ? Number(limitArg.split('=')[1]) : 0;
  const pending = limit > 0 ? allPending.slice(0, limit) : allPending;

  console.log(`Provider: FLUX.1-schnell ZeroGPU Space (HF_TOKEN=${Boolean(hfToken)})`);
  console.log(`Total: ${PRODUCTS.length} | Already uploaded: ${PRODUCTS.length - allPending.length} | Running: ${pending.length}`);

  let done = 0;
  let failed = 0;

  // Concurrency = 2 so ZeroGPU stays happy and finishes fast (~4–5 min for 53 images)
  const queue = [...pending.entries()];
  async function worker() {
    while (queue.length > 0) {
      const [idx, product] = queue.shift();
      const existing = findExistingLocal(outDir, product.id);
      if (existing) {
        try {
          const buf = fs.readFileSync(existing.path);
          const url = await uploadToCloudinary(
            buf,
            existing.mime,
            `${product.id}${existing.ext}`,
            product.id.toLowerCase(),
            env,
          );
          patchProductUrl(dataPath, product.id, url);
          done++;
          console.log(`[${done + failed}/${pending.length}] UPLOADED LOCAL ${product.id} -> ${url}`);
          continue;
        } catch (err) {
          console.error(`Local upload failed for ${product.id}, regenerating: ${err.message}`);
        }
      }

      const prompt = buildPrompt(product);
      let ok = false;
      for (let attempt = 1; attempt <= 2 && !ok; attempt++) {
        try {
          const gen = await generateWithFallback(prompt, hfToken, 2000 + idx * 17 + attempt, idx);
          const localFile = path.join(outDir, `${product.id}${gen.ext}`);
          fs.writeFileSync(localFile, gen.buf);
          const url = await uploadToCloudinary(
            gen.buf,
            gen.mime,
            `${product.id}${gen.ext}`,
            product.id.toLowerCase(),
            env,
          );
          patchProductUrl(dataPath, product.id, url);
          done++;
          ok = true;
          console.log(`[${done + failed}/${pending.length}] OK ${product.id} (${gen.provider}) -> ${url}`);
        } catch (err) {
          if (attempt >= 2) {
            failed++;
            console.error(`[${done + failed}/${pending.length}] FAIL ${product.id}: ${err.message}`);
          } else {
            await new Promise((r) => setTimeout(r, 3000));
          }
        }
      }
    }
  }

  await Promise.all([worker(), worker()]);
  console.log(`\nSummary: Uploaded ${done}, Failed ${failed}`);
  if (failed > 0) process.exitCode = 1;
}

main().catch((err) => {
  console.error('Fatal:', err.message);
  process.exit(1);
});
