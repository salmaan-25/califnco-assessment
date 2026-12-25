# Califnco External Services Setup Checklist

Complete these accounts in parallel while we develop. **Never commit `.env` files or API keys to Git.**

---

## 1. Firebase (Required for Phase 1+)
1. Go to https://console.firebase.google.com/ and create a new project (e.g., `califnco-assessment`). Use the **Spark (free) plan**.
2. **Authentication** → Get Started → Enable **Email/Password**.
3. **Firestore Database** → Create database → Choose nearest region (e.g., `asia-south1`) → Start in production mode.
4. **Firestore Rules** → Paste the contents of root [`firestore.rules`](../firestore.rules) and click Publish.
5. **Project Settings** → General → Add **Web App** (e.g., `califnco-web-shared`). Copy the `firebaseConfig` values into BOTH:
   - `mobile/.env` (with `EXPO_PUBLIC_FIREBASE_*` prefix)
   - `admin/.env` (with `VITE_FIREBASE_*` prefix)
6. **Admin Account Setup (trusted manual process):**
   - Register a user via Auth Console (e.g., `admin@califnco.com`).
   - In Firestore, create `users/{that-uid}` with:
     ```json
     {
       "uid": "<that-uid>",
       "name": "Califnco Admin",
       "email": "admin@califnco.com",
       "phone": "+919000000000",
       "role": "Admin",
       "createdAt": "<server timestamp>"
     }
     ```
   - Never add a public "Sign up as Admin" button.

---

## 2. Cloudinary (Free Image Hosting — Catalog + n8n AI Images)
1. Sign up free at https://cloudinary.com/.
2. Note your **Cloud Name** from the Dashboard.
3. Go to **Settings → Upload → Upload presets** → Add an **Unsigned** upload preset (e.g., `califnco_unsigned`) with folder `califnco/products`.
4. (Optional for API upload scripts/n8n) Note **API Key** and **API Secret** (keep only in local `.env` / n8n credentials).

---

## 3. Razorpay Test Mode (Required for Phase 3)
1. Sign up at https://dashboard.razorpay.com/.
2. Switch the top toggle to **Test Mode**.
3. Go to **Account & Settings → API Keys → Generate Test Key**.
4. Save:
   - `RAZORPAY_KEY_ID` (starts with `rzp_test_...`) → safe for client checkout display (`EXPO_PUBLIC_RAZORPAY_KEY_ID`) + Vercel env.
   - `RAZORPAY_KEY_SECRET` → **ONLY** in Vercel Project Environment Variables (never in `mobile/.env`!).

---

## 4. Vercel (Required for Phase 4 Live Admin Panel)
1. Sign up at https://vercel.com/ with GitHub.
2. Push this repo to GitHub (or deploy via `npx vercel`).
3. Import project with **Root Directory** = `admin`.
4. Framework Preset = **Vite**.
5. Add all `VITE_FIREBASE_*` variables plus `RAZORPAY_KEY_ID` and `RAZORPAY_KEY_SECRET` in **Vercel → Settings → Environment Variables**.

---

## 5. Email & SMS Notifications (Required for Phase 8)
- **EmailJS** (https://www.emailjs.com/, free 200 emails/mo): Create a Service + Email Template, note Service ID, Template ID, and Public Key.
- **TextBee** (https://textbee.dev/, free Android SMS gateway): Sign up, install the TextBee Android app on your phone, link device, note API Key & Device ID.
- *(Free fallback for email: Resend free tier via `admin/api/send-email.ts`.)*

---

## 6. AI Automation (n8n + Google Sheets + Gemini + Hugging Face + Meta Graph API)
Start checking **Meta/Instagram prerequisites early** because Meta app linkage is the most common bottleneck!

1. **Google Sheet**: Create `Califnco Daily Products` with columns matching `automation/sample-products.csv`.
2. **Gemini API**: https://aistudio.google.com/apikey → Create free API key for caption + hashtags.
3. **Hugging Face**: https://huggingface.co/settings/tokens → Create a Read token with Inference permission (or use our documented free fallback if rate-limited/paid).
4. **Meta / Instagram**:
   - Convert an Instagram account to a **Professional (Business or Creator)** account.
   - Link it to a **Facebook Page**.
   - Create an app at https://developers.facebook.com/ (Business type).
   - Add **Instagram Graph API** permissions (`instagram_basic`, `instagram_content_publish`, `pages_show_list`, `pages_read_engagement`).
   - Generate a long-lived access token and note your **Instagram Business Account ID** (`ig_user_id`).
5. **n8n Docker**: Run `docker compose up -d` inside `automation/` and open http://localhost:5678.
