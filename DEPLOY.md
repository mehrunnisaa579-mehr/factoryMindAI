# Deploying FactoryMind AI

FactoryMind AI runs as a single Node.js service (`server.ts`) that serves both the built React frontend (`dist/`) and the backend Gemini API routes (`/api/health`, `/api/chat`, `/api/work-order`).

## Prerequisites

- A GitHub repository containing this codebase (without `.env` or secrets).
- A Google Gemini API key from [Google AI Studio](https://aistudio.google.com/).
- Node.js 20+ (Render config targets Node 22).

## Option 1: Deploy to Render (Free Web Service)

### Using `render.yaml` (Blueprint)
1. Push your repository to GitHub.
2. Open the [Render Dashboard](https://dashboard.render.com/) and click **New +** -> **Blueprint**.
3. Connect your GitHub repository; Render automatically detects `render.yaml` in the root:
   - **Plan**: `free`
   - **Build Command**: `npm install && npm run build`
   - **Start Command**: `npm start` (`tsx server.ts`)
   - **Health Check Path**: `/api/health`
   - **Environment Variables**: `NODE_VERSION=22`, `NODE_ENV=production`, and `GEMINI_API_KEY` (`sync: false`).
4. When prompted for `GEMINI_API_KEY`, paste your Google Gemini API key and click **Apply**.
5. Optional: if your Gemini API key uses a different model than `gemini-4-hydrogen` (for example `gemini-2.5-flash`), add `GEMINI_MODEL` in the Render service **Environment** tab.

### Manual Setup on Render (without Blueprint)
1. Click **New +** -> **Web Service** and connect your GitHub repo.
2. Set **Runtime** to **Node**, **Instance Type** to **Free**.
3. Set **Build Command** to `npm install && npm run build`.
4. Set **Start Command** to `npm start`.
5. Add environment variables:
   - `NODE_VERSION` = `22`
   - `NODE_ENV` = `production`
   - `GEMINI_API_KEY` = `<your Gemini API key>`
   - `GEMINI_MODEL` = `gemini-4-hydrogen` *(optional override)*
6. Deploy and verify:
   - `GET https://<your-service>.onrender.com/api/health` -> `{"ok":true,"keyPresent":true,"model":"..."}`
   - `GET https://<your-service>.onrender.com/api/health?live=1` -> confirms a live Gemini call succeeds (`"live":true`).

*Note on Render Free Tier*: Free web services spin down after 15 minutes of inactivity, so the first request after idle takes ~30–50 seconds.

---

## Option 2: Alternative — Google Cloud Run

You can deploy the exact same Express + Vite app to Cloud Run using Google Cloud Buildpacks (`--source .`), without needing a separate Dockerfile:

1. Install and authenticate the Google Cloud CLI:
   ```bash
   gcloud auth login
   gcloud config set project YOUR_GCP_PROJECT_ID
   ```
2. Build and deploy from the project root:
   ```bash
   gcloud run deploy factorymind-ai \
     --source . \
     --region asia-south1 \
     --allow-unauthenticated \
     --set-env-vars NODE_ENV=production \
     --set-secrets GEMINI_API_KEY=GEMINI_API_KEY:latest
   ```
   *(Alternatively, for quick testing instead of Secret Manager, pass `--set-env-vars NODE_ENV=production,GEMINI_API_KEY=YOUR_KEY` — avoid checking keys into scripts or git.)*
3. Cloud Run automatically injects `PORT` (default `8080`), builds with `npm run build` via Node buildpacks, and launches `npm start` (`tsx server.ts`), binding on `0.0.0.0:$PORT`.
4. Verify your deployed Cloud Run URL:
   ```bash
   curl https://<your-cloud-run-url>/api/health?live=1
   ```

