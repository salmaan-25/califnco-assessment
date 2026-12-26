/**
 * Safe preflight checker for automation/.env (NEVER prints secret values!).
 * Tests live connectivity to:
 *   1. Gemini API (captions & hashtags)
 *   2. Cloudflare Workers AI credentials
 *   3. Cloudinary config
 *   4. Meta Graph API token + IG_USER_ID (when set)
 *
 * Usage: node scripts/test-automation-keys.mjs
 */
import fs from 'node:fs';
import path from 'node:path';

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

async function main() {
  const env = loadEnv(path.join(process.cwd(), 'automation', '.env'));

  // 1. Gemini
  console.log('=== 1. Gemini API ===');
  if (!env.GEMINI_API_KEY) {
    console.log('  MISSING GEMINI_API_KEY');
  } else {
    for (const model of ['gemini-3.5-flash-lite', 'gemini-3.8-flash']) {
      try {
        const res = await fetch(
          `https://generativelanguage.googleapis.com/v1beta/models/${model}:generateContent?key=${env.GEMINI_API_KEY}`,
          {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({
              contents: [{ parts: [{ text: 'Write a 1-sentence Instagram caption for a water purifier and 3 hashtags.' }] }],
            }),
            signal: AbortSignal.timeout(15000),
          },
        );
        const data = await res.json();
        if (res.ok) {
          console.log(`  OK (${model}) -> ${data.candidates?.[0]?.content?.parts?.[0]?.text?.slice(0, 110).replace(/\n/g, ' ')}`);
        } else {
          console.log(`  FAIL (${model}) HTTP ${res.status}: ${data.error?.message || JSON.stringify(data).slice(0, 160)}`);
        }
      } catch (err) {
        console.log(`  ERR (${model}): ${err.message}`);
      }
    }
  }

  // 2. Cloudflare & Cloudinary presence
  console.log('=== 2. Cloudflare Workers AI ===');
  console.log(`  CLOUDFLARE_ACCOUNT_ID: ${env.CLOUDFLARE_ACCOUNT_ID ? 'SET' : 'MISSING'}`);
  console.log(`  CLOUDFLARE_API_TOKEN:  ${env.CLOUDFLARE_API_TOKEN ? 'SET' : 'MISSING'}`);

  console.log('=== 3. Cloudinary ===');
  console.log(`  CLOUDINARY_CLOUD_NAME:    ${env.CLOUDINARY_CLOUD_NAME ? 'SET' : 'MISSING'}`);
  console.log(`  CLOUDINARY_UPLOAD_PRESET: ${env.CLOUDINARY_UPLOAD_PRESET ? 'SET' : 'MISSING'}`);

  // 4. Meta / Instagram Graph API
  console.log('=== 4. Meta / Instagram Graph API ===');
  if (!env.IG_USER_ID || !env.META_ACCESS_TOKEN) {
    console.log(`  IG_USER_ID:        ${env.IG_USER_ID ? 'SET' : 'MISSING'}`);
    console.log(`  META_ACCESS_TOKEN: ${env.META_ACCESS_TOKEN ? 'SET' : 'MISSING'}`);
  } else {
    try {
      const res = await fetch(
        `https://graph.facebook.com/v27.0/${env.IG_USER_ID}?fields=id,username,media_count&access_token=${encodeURIComponent(env.META_ACCESS_TOKEN)}`,
        { signal: AbortSignal.timeout(15000) },
      );
      const data = await res.json();
      if (res.ok) {
        console.log(`  OK -> @${data.username} (id=${data.id}, posts=${data.media_count})`);
      } else {
        console.log(`  FAIL HTTP ${res.status}: ${data.error?.message || JSON.stringify(data).slice(0, 200)}`);
      }
    } catch (err) {
      console.log(`  ERR: ${err.message}`);
    }
  }
}

main();
