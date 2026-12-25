# Califnco — Round 1 Software Developer Assessment

Monorepo containing:
- **[`mobile/`](./mobile)** — React Native (Expo SDK 58 + TypeScript) Android e-commerce app for **Customers** and **Dealers**
- **[`admin/`](./admin)** — React + Vite + TypeScript + Tailwind CSS live **Admin Console** (deployed on **Vercel**) + serverless Razorpay endpoints (`admin/api/`)
- **[`automation/`](./automation)** — Dockerized **n8n** daily Instagram product-posting workflow (Google Sheets + AI image gen + Gemini captions + Cloudinary + Meta Graph API)
- **[`scripts/`](./scripts)** — 54-product water purifier catalog data, image URL verifier, and controlled Firestore seeder
- **[`docs/`](./docs)** — Setup checklist ([`docs/setup.md`](./docs/setup.md)) and shared Firestore schema ([`docs/firestore-schema.md`](./docs/firestore-schema.md))
- **[`firestore.rules`](./firestore.rules)** — Role-protected Cloud Firestore Security Rules

## Quick Start

### 1. External accounts
Follow [`docs/setup.md`](./docs/setup.md) to configure Firebase (Spark plan), Cloudinary, Razorpay Test Mode, Vercel, and Meta/Instagram.

### 2. Admin Panel (Vercel)
```bash
cd admin
cp .env.example .env   # fill Firebase Web Config
npm install
npm run dev
```

### 3. Mobile App (Expo Go)
```bash
cd mobile
cp .env.example .env   # fill same Firebase Web Config + Razorpay test key + Vercel API URL
npm install
npx expo start
```

### 4. Seed 50+ Products
```bash
node scripts/verify-images.mjs
$env:ADMIN_EMAIL="admin@califnco.com"
$env:ADMIN_PASSWORD="your-admin-password"
node scripts/seed-products.mjs
```

### 5. n8n Automation
```bash
cd automation
docker compose up -d
```

## Security Notes
- Never commit `.env`, API secrets, or Firebase service-account keys.
- `RAZORPAY_KEY_SECRET` lives strictly in **Vercel Environment Variables** (`admin/api/`), never in the mobile app or client bundle.
- Public signup cannot assign `Admin` role or self-approve a `Dealer` account (enforced by [`firestore.rules`](./firestore.rules)).
