# Califnco Daily Instagram Automation (n8n + Docker)

Mandatory daily scheduled workflow publishing **1 water-purifier product/day** to Instagram using:
- **Orchestrator**: n8n in Docker (`Asia/Kolkata` timezone)
- **Source**: Google Sheet `Califnco Daily Products` (schema in [`sample-products.csv`](./sample-products.csv))
- **Image AI**: **Cloudflare Workers AI** (`@cf/black-forest-labs/flux-1-schnell` — free tier, 10,000 neurons/day, no credit card, zero watermarks)
  - *Free-tier substitution note:* Hugging Face's legacy `hf-inference` endpoint deprecated FLUX/SDXL (`HTTP 410`), HF router providers require a payment card (`HTTP 402`), and public ZeroGPU Spaces enforce strict shared IP cooldowns. Cloudflare Workers AI provides a reliable, fast, zero-cost, card-free REST API for daily scheduled automation.
- **Public Image Host**: Cloudinary (unsigned upload preset or API upload)
- **Caption + Hashtags LLM**: Google Gemini API (free tier)
- **Publisher**: Meta Graph API (Instagram Professional account linked to Facebook Page)

## Required Keys in `automation/.env`
```env
CLOUDINARY_CLOUD_NAME=...
CLOUDINARY_UPLOAD_PRESET=...
CLOUDINARY_API_KEY=...
CLOUDINARY_API_SECRET=...
CLOUDFLARE_ACCOUNT_ID=...
CLOUDFLARE_API_TOKEN=...
GEMINI_API_KEY=...
IG_USER_ID=...
META_ACCESS_TOKEN=...
```

## Quick Start
```bash
cd automation
docker compose up -d
```
Open http://localhost:5678, complete owner setup, and import [`workflow-export/califnco-daily-instagram.json`](./workflow-export/califnco-daily-instagram.json).

## Workflow Nodes
1. **Schedule Trigger** — Daily (`09:00 Asia/Kolkata`). Activate workflow after manual test.
2. **Google Sheets (Read Rows)** — Read `Califnco Daily Products`.
3. **Code Node** — Select the **first row** where `posting_status === "pending"`. If none, stop cleanly.
4. **Google Sheets (Update Row)** — Set `posting_status = "processing"`.
5. **HTTP Request (Cloudflare Workers AI)** — `POST /client/v4/accounts/{account_id}/ai/run/@cf/black-forest-labs/flux-1-schnell` → returns base64 image.
6. **Code Node** — Convert base64 to `data:image/jpeg;base64,...` ready for Cloudinary upload.
7. **HTTP Request (Cloudinary Upload)** — Upload → obtain public `https://res.cloudinary.com/...` `secure_url`.
8. **HTTP Request (Gemini API)** — Generate concise caption, CTA, and 6–10 relevant hashtags (no invented claims, prices, or certifications).
9. **HTTP Request (Meta Graph API — Create Media Container)** — `POST /{ig-user-id}/media`.
10. **Wait (15s)** — Allow Meta container processing.
11. **HTTP Request (Meta Graph API — Publish)** — `POST /{ig-user-id}/media_publish`.
12. **Google Sheets (Update Row — Success)** — Save `posting_status = "posted"`, `generated_image_url`, `generated_caption`, `instagram_media_id`, `posted_at`, clear `error_message`.
13. **Error Trigger Branch** — Save `posting_status = "failed"` and exact `error_message` (never false success).

> Keep Docker running at the scheduled trigger time so n8n executes automatically without manual input.
