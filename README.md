# FactoryMind AI

**Predict. Guide. Automate.**

An AI Maintenance Engineer built for Pakistani factories (textile, cement, pharma, and food processing) to spot failing equipment early, guide floor technicians in Urdu, Roman Urdu, or English from real equipment manuals, and turn diagnoses into printable work orders and supervisor alerts.

---

## The Problem

Unplanned machine breakdowns on Pakistani factory floors carry severe operational and financial costs:
- **Costly unplanned downtime**: Stoppages on continuous production lines cost **lakhs of rupees per hour** in lost output, wasted raw material, and missed export deadlines.
- **Tribal knowledge locked in one head**: Troubleshooting know-how often lives in the memory of a single senior ustad or chief engineer — when they are off-shift or unavailable, repairs stall.
- **Unread OEM manuals**: Hundreds of pages of technical English PDFs sit unused in cabinets or shared drives while floor technicians work primarily in Urdu or Roman Urdu.
- **Unsearchable repair history**: Past fault logs are kept on paper registers or disconnected spreadsheets, so teams repeatedly re-diagnose recurring bearing, cooling, and alignment faults.

---

## Who Uses It

- **Floor Technician**: Checks machine status, asks maintenance questions by text or voice in Urdu, Roman Urdu, or English, follows step-by-step manual-cited repair instructions, and uses printed work orders beside the machine.
- **Shift Supervisor**: Reviews red/critical alerts, inspects why a machine was flagged, dispatches a structured work order to an assigned technician, and sends alert summaries via WhatsApp or email.
- **Plant Manager**: Monitors overall plant health across 100 machines, tracks model validation metrics (precision, recall, F1), and evaluates new live sensor readings against healthy operating baselines.

---

## Feature List

### Core
- **Plant Health Dashboard**: Displays 100 factory machines (`M-001`–`M-100`) with Green / Yellow / Red status indicators, failure risk %, plain-English diagnostic reasons, search, status filtering, and sorting.
- **Machine Detail Drawer**: Shows all 5 sensor readings (`air_temp`, `process_temp`, `rpm`, `torque`, `tool_wear`) side-by-side against healthy baseline averages, flagged reasons, and prior repair history for that machine.
- **Test a New Reading**: Evaluates 5 live sensor values against documented AI4I failure rules and healthy baseline deviations with instant Green / Yellow / Red scoring, computed telemetry (`Temp Gap`, `Power`, `Wear × Torque`), and strict range validation.
- **Model Accuracy View**: Displays held-out validation metrics (`Precision`, `Recall`, `F1 Score`, `Alert Threshold`, `Held-Out Test Rows`) directly from `src/data/metrics.json`.

### Smart
- **Manual-Grounded AI Technician Chat**: Searches the extracted ABB Low Voltage Motors manual (`src/data/manual.json`), retrieves the top 3 matching pages, and answers via Gemini (`gemini-4-hydrogen`) strictly from those pages with clickable `Manual p.N` citation pills and snippet previews.
- **Bilingual Urdu / Roman Urdu / English Support**: Detects query language (`urdu_script`, `roman_urdu`, `english`), expands Urdu/Roman Urdu technical terms (e.g., *garam*, *awaaz*, *کمپن*, *بیرنگ*), replies in the same language, and supports browser voice input (`ur-PK` / `en-US`) plus read-aloud (`speechSynthesis`).
- **Past Repair History Matching**: Matches the selected machine ID and fault keywords against `src/data/history.json` to surface similar historical repairs inside both Chat (`"Similar past repair"`) and the Machine Detail Drawer.
- **Offline Fallback Engine**: If the Gemini API is unavailable, rate-limited, or times out, degrades cleanly to deterministic grounded responses citing retrieved manual pages and excerpts.

### Production
- **Automated Work Order Generation**: Generates structured JSON work orders (work order ID, machine ID, problem summary, priority, 3–5 repair steps, assigned technician, estimated downtime, date) via Gemini with deterministic fallback, editable status/technician, `localStorage` persistence, and clean black-on-white print/PDF output.
- **Supervisor Alerts & Demo Simulation**: Logs critical red machines on the Alerts screen, includes a `"Simulate machine turning red"` demo trigger, and builds pre-filled WhatsApp (`wa.me`) and Email (`mailto:`) dispatch links for the configured supervisor contact.

---

## Architecture

1. **Offline ML Training (Google Colab)**: An `XGBoost` classifier was trained offline on the AI4I 2020 Predictive Maintenance Dataset. Held-out test predictions (`100` machines), healthy sensor baselines, and validation metrics were exported as static JSON (`src/data/machines.json`, `baseline.json`, `metrics.json`).
2. **React Frontend**: Loads the exported JSON datasets plus extracted manual pages (`manual.json`) and repair records (`history.json`), runs client-side keyword retrieval (`src/utils/retrieval.ts`) and deterministic rule scoring (`src/utils/scoring.ts`), and renders the 7 views.
3. **Express API Proxy (`server.ts`)**: Serves the Vite app and proxies `/api/chat` and `/api/work-order` requests to Google Gemini (`@google/genai`, `gemini-4-hydrogen`), keeping `GEMINI_API_KEY` strictly on the server.

```text
[Offline Colab: XGBoost on AI4I 2020]
        │  exports machines.json, metrics.json, baseline.json
        ▼
┌─────────────────────────────────────────────────────────────┐
│ React 19 + TypeScript + Tailwind UI (src/App.tsx)           │
│  ├─ Health Dashboard & Detail Drawer                        │
│  ├─ Test a New Reading ──► Deterministic Rule Engine        │
│  │                         (src/utils/scoring.ts)           │
│  └─ AI Technician Chat ──► Client Keyword RAG               │
│                            (src/utils/retrieval.ts          │
│                             over manual.json & history.json)│
└──────────────┬───────────────────────────┬──────────────────┘
               │ POST /api/chat            │ POST /api/work-order
               ▼                           ▼
┌─────────────────────────────────────────────────────────────┐
│ Express Server (server.ts) — loads GEMINI_API_KEY from .env │
│  └─► Google Gemini API (@google/genai · gemini-4-hydrogen)  │
└─────────────────────────────────────────────────────────────┘
```

---

## Tech Stack

- **Frontend**: React 19, TypeScript, Vite 8, Tailwind CSS v4, Lucide React
- **Backend**: Node.js, Express 4, `dotenv`, `@google/genai`, `tsx`
- **Browser APIs**: Web Speech API (`SpeechRecognition` / `webkitSpeechRecognition`), Web Speech Synthesis (`speechSynthesis`), `window.print()`, `localStorage`
- **Testing & Quality**: TypeScript (`tsc --noEmit`), Node native test runner (`node:test` via `tsx`)

---

## Datasets and Sources

- **Failure Prediction Dataset**: [AI4I 2020 Predictive Maintenance Dataset](https://archive.ics.uci.edu/dataset/601/ai4i+2020+predictive+maintenance+dataset) (UCI Machine Learning Repository, ID `601`).
- **Equipment Manual**: *Low Voltage Motors — Manual for Low Voltage Motors (Installation, operation, maintenance and safety manual, 01-2009, 3GZF500730-85)* by **ABB** ([PDF source](https://library.e.abb.com/public/70a30c0d0999feacc1257dd90035cf07/LVStdMotorsManual_EN_01_2009.pdf)), 25 non-empty text pages extracted to `src/data/manual.json`.
- **Maintenance History**: 25 sample historical repair records (`src/data/history.json`) created for demo matching across `ERR-101`–`ERR-302`.

---

## Model Validation Metrics (Accuracy)

Values loaded from `src/data/metrics.json` and reproduced deterministically by `scripts/train_report.py` (`XGBoost on AI4I 2020`, `75/25` stratified split, `2,500` held-out test rows, `scale_pos_weight = 7246 / 254 = 28.5276`, alert threshold `80.0%` / `0.80`):
- **Precision**: `86.3%` (`0.8625`)
- **Recall**: `81.2%` (`0.8118`) — *Recall matters most for factory maintenance because a missed failure causes costly unplanned line downtime and secondary equipment damage, which costs far more than a false alarm.*
- **F1 Score**: `83.6%` (`0.8364`)

### Confusion Matrix (2,500 Held-Out Test Rows: 85 Failures, 2,415 Normal)
- **Caught failures (TP)**: `69`
- **False alarms (FP)**: `11`
- **Missed failures (FN)**: `16`
- **Correct normal (TN)**: `2,404`

### Feature Importance (XGBoost Gain %)
1. `rpm` (Rotation speed): `31.67%`
2. `power` (Mechanical power): `22.34%`
3. `tool_wear` (Tool wear): `18.86%`
4. `torque` (Torque): `11.90%`
5. `temp_diff` (Temperature gap): `7.09%`
6. `process_temp` (Process temperature): `3.19%`
7. `air_temp` (Air temperature): `2.54%`
8. `type` (Machine grade L/M/H): `2.41%`

Re-run locally anytime with:
```bash
python scripts/train_report.py
```

### Retrieval evaluation (20 questions)

Evaluated via `npx tsx scripts/eval_retrieval.ts` on `tests/retrieval_eval.json` (`7` English, `7` Roman Urdu, `3` Urdu script in-scope; `3` out-of-scope):

| Metric | Before (Keyword) | After (BM25 + Phrases + Cutoff) |
| --- | --- | --- |
| Top-1 hit rate (17 in-scope) | 14/17 (82.4%) | 17/17 (100.0%) |
| Top-3 hit rate (17 in-scope) | 16/17 (94.1%) | 17/17 (100.0%) |
| Out-of-scope refusals (3 OOS) | 0/3 (0.0%) | 3/3 (100.0%) |

---

## Setup Steps

**Prerequisites**: Node.js 20+ (tested on Node 24) and a Google Gemini API key.

1. Install dependencies:
   ```bash
   npm install
   ```
2. Copy `.env.example` to `.env`:
   ```bash
   cp .env.example .env
   ```
   *(On Windows PowerShell: `Copy-Item .env.example .env`)*
3. Set `GEMINI_API_KEY` inside `.env` to your real Gemini API key.
4. Start the development server:
   ```bash
   npm run dev
   ```
   Open `http://localhost:3000` in Google Chrome (recommended for Urdu/English Web Speech API support).

---

## How to Deploy

1. Build the production client bundle:
   ```bash
   npm run build
   ```
2. Set environment variables on your host (`NODE_ENV=production`, `PORT=3000`, `GEMINI_API_KEY=<your-key>`).
3. Start the Express server serving `dist/` and `/api/*`:
   ```bash
   npm start
   ```
   Any Node.js hosting platform (Render, Railway, Fly.io, Cloud Run, or a factory local server) can run `npm run build` followed by `npm start`.

---

## Honest Limitations

- **Dashboard machines are static test-split rows scored offline**: The 100 machines on the Health Dashboard come from `src/data/machines.json` (exported from offline Colab evaluation) rather than a live PLC/MQTT stream or live XGBoost server.
- **Repair history is sample data**: The 25 repair logs in `src/data/history.json` and the 4 assignable technicians (`Ahmed Raza`, `Bilal Khan`, `Usman Ali`, `Imran Shah`) are representative sample records for demonstration.
- **Alerts require one human click**: Alerts populate in-app and generate pre-filled WhatsApp (`wa.me`) and Email (`mailto:`) links; no WhatsApp Business API or SMTP server sends messages automatically in the background.
- **"Test a New Reading" uses a deterministic rule engine**: Live form submissions are scored by `src/utils/scoring.ts` using documented AI4I failure thresholds and healthy-baseline deviations rather than running XGBoost in the browser.
- **Retrieval is keyword-based over one motor manual**: Manual Q&A uses synonym-expanded keyword matching over 25 pages of a single ABB Low Voltage Motors manual (`src/data/manual.json`), not vector embeddings across multiple factory machines.

---

## Team

- `[Member 1 name - role]`
- `[Member 2 name - role]`
