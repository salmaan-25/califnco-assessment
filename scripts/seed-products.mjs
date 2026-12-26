/**
 * Controlled Firestore catalog seeder using the Admin Firebase account.
 * No service-account JSON required! Reads Firebase config from admin/.env.
 *
 * Usage:
 *   $env:ADMIN_EMAIL="admin@califnco.com"
 *   $env:ADMIN_PASSWORD="your-admin-password"
 *   node scripts/seed-products.mjs
 */
import fs from 'node:fs';
import path from 'node:path';
import { createRequire } from 'node:module';
import { PRODUCTS } from './products-data.mjs';

const require = createRequire(path.join(process.cwd(), 'admin', 'package.json'));
const { initializeApp } = require('firebase/app');
const { getAuth, signInWithEmailAndPassword } = require('firebase/auth');
const { getFirestore, doc, setDoc, serverTimestamp } = require('firebase/firestore');

function loadEnvFile(filePath) {
  if (!fs.existsSync(filePath)) return {};
  const map = {};
  for (const line of fs.readFileSync(filePath, 'utf8').split(/\r?\n/)) {
    const trimmed = line.trim();
    if (!trimmed || trimmed.startsWith('#')) continue;
    const idx = trimmed.indexOf('=');
    if (idx === -1) continue;
    const key = trimmed.slice(0, idx).trim();
    let val = trimmed.slice(idx + 1).trim();
    if ((val.startsWith('"') && val.endsWith('"')) || (val.startsWith("'") && val.endsWith("'"))) {
      val = val.slice(1, -1).trim();
    }
    map[key] = val;
  }
  return map;
}

async function main() {
  const env = { ...loadEnvFile(path.join(process.cwd(), 'admin', '.env')), ...process.env };
  const email = env.ADMIN_EMAIL;
  const password = env.ADMIN_PASSWORD;

  if (!env.VITE_FIREBASE_API_KEY || !env.VITE_FIREBASE_PROJECT_ID) {
    throw new Error('Missing admin/.env Firebase configuration.');
  }
  if (!email || !password) {
    throw new Error('Set ADMIN_EMAIL and ADMIN_PASSWORD environment variables before running.');
  }

  const missingImages = PRODUCTS.filter((p) => !p.imageUrl);
  if (missingImages.length > 0 && env.ALLOW_EMPTY_IMAGES !== 'true') {
    throw new Error(
      `${missingImages.length} products have empty imageUrl. Populate verified Cloudinary URLs first, or set ALLOW_EMPTY_IMAGES=true for dry schema testing.`,
    );
  }

  const app = initializeApp({
    apiKey: env.VITE_FIREBASE_API_KEY,
    authDomain: env.VITE_FIREBASE_AUTH_DOMAIN,
    projectId: env.VITE_FIREBASE_PROJECT_ID,
    storageBucket: env.VITE_FIREBASE_STORAGE_BUCKET,
    messagingSenderId: env.VITE_FIREBASE_MESSAGING_SENDER_ID,
    appId: env.VITE_FIREBASE_APP_ID,
  });

  const auth = getAuth(app);
  const db = getFirestore(app);

  console.log(`Signing in as ${email}...`);
  await signInWithEmailAndPassword(auth, email, password);

  console.log(`Seeding ${PRODUCTS.length} products into Firestore...`);
  for (const p of PRODUCTS) {
    await setDoc(doc(db, 'products', p.id), {
      ...p,
      isActive: true,
      createdAt: serverTimestamp(),
    });
  }

  console.log(`Done! Seeded ${PRODUCTS.length} active products.`);
  process.exit(0);
}

main().catch((err) => {
  console.error('Seed failed:', err.message);
  process.exit(1);
});
