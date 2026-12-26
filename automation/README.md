# Califnco Daily Instagram Automation (n8n + Docker)

Mandatory daily scheduled workflow publishing **1 water-purifier product/day** to Instagram using:
- **Orchestrator**: n8n in Docker (`Asia/Kolkata` timezone)
- **Source**: Google Sheet `Califnco Daily Products` (schema in [`sample-products.csv`](./sample-products.csv))
- **Image AI**: Official Hugging Face **`FLUX.1-schnell` ZeroGPU Space Gradio API** (`https://black-forest-labs-flux-1-schnell.hf.space/gradio_api/call/infer` with `HF_TOKEN`)
  - *Free-tier substitution note:* As of testing, Hugging Face's legacy `hf-inference` endpoint deprecated FLUX/SDXL (`HTTP 410`) and router Inference Providers (`fal-ai`, `wavespeed`, `replicate`) require a verified payment card (`HTTP 402`). The official `FLUX.1-schnell` ZeroGPU Space Gradio API works at zero cost with no card required using the same `HF_TOKEN`.
- **Public Image Host**: Cloudinary (unsigned upload preset or API upload)
- **Caption + Hashtags LLM**: Google Gemini API (free tier)
- **Publisher**: Meta Graph API (Instagram Professional account linked to Facebook Page)

## Quick Start
```bash
cd automation
docker compose up -d
```
Open http://localhost:5678 and complete the initial local owner setup.

## Workflow Nodes (Build & Export to `workflow-export/`)
1. **Schedule Trigger** — Daily (e.g., `09:00 Asia/Kolkata`). Activate workflow after manual test.
2. **Google Sheets (Read Rows)** — Read `Califnco Daily Products`.
3. **Code / Filter Node** — Select the **first row** where `posting_status === "pending"`. If none, exit cleanly.
4. **Google Sheets (Update Row)** — Set `posting_status = "processing"`.
5. **HTTP Request (AI Image Generation)** — Call Hugging Face Inference API (or documented zero-cost fallback) with a clean studio commercial product prompt.
6. **HTTP Request (Cloudinary Upload)** — Upload generated binary image → obtain public `https://` `secure_url`.
7. **HTTP Request (Gemini API)** — Generate concise caption, CTA, and relevant hashtags (no invented certifications, discounts, or health claims).
8. **Validation Node** — Confirm `generated_image_url` is HTTPS and caption is non-empty.
9. **HTTP Request (Meta Graph API — Create Media Container)** — `POST /{ig-user-id}/media` with `image_url` & `caption`.
10. **Wait / Poll Status** — Wait until container status is `FINISHED`.
11. **HTTP Request (Meta Graph API — Publish)** — `POST /{ig-user-id}/media_publish` with `creation_id`.
12. **Google Sheets (Update Row — Success)** — Write `posting_status = "posted"`, `generated_image_url`, `generated_caption`, `instagram_media_id`, `posted_at`, clear `error_message`.
13. **Error Trigger Branch** — Write `posting_status = "failed"` and exact `error_message` without fabricating success.

> Keep Docker running at the scheduled trigger time so n8n executes automatically without manual input.
