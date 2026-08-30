# StockCheck AI

**Upload a product photo. AI identifies what it's made of. The app tells you if you can build it — right now, from what's in stock.**

StockCheck AI combines Google Gemini Vision with a deterministic inventory engine: Gemini identifies the product in a photo and the materials it requires, then a plain TypeScript module (no AI involved) cross-checks those requirements against live stock and returns a clear **Available / Insufficient / Not Available** verdict per material, plus an overall yes/no answer.

[![Next.js](https://img.shields.io/badge/Next.js-16-black)](https://nextjs.org/)
[![React](https://img.shields.io/badge/React-19-61DAFB)](https://react.dev/)
[![TypeScript](https://img.shields.io/badge/TypeScript-5-3178C6)](https://www.typescriptlang.org/)
[![Tailwind CSS](https://img.shields.io/badge/Tailwind-4-06B6D4)](https://tailwindcss.com/)
[![Gemini API](https://img.shields.io/badge/Google-Gemini-4285F4)](https://ai.google.dev/)
[![Vitest](https://img.shields.io/badge/Tested%20with-Vitest-6E9F18)](https://vitest.dev/)

## Why

Small-batch makers and craft sellers get asked "can you make this?" from a reference photo all the time. Answering means mentally matching the product against a stockroom. StockCheck AI automates that judgment call: identify the product, work out its bill of materials, check it against real quantities on hand.

## How it works

1. Upload a JPEG, PNG, or WebP (max 8 MB) of a product.
2. Gemini Vision returns a structured report: product name, visible parts, and the materials needed to make it.
3. `src/lib/check.ts` compares those quantities against inventory — **no AI in this step**, so stock decisions stay deterministic and auditable.
4. You get a materials table (Available / Insufficient / Not Available) and an overall verdict.

An **Inventory** page lets you edit stock levels and reset them back to seed data at any time.

## Features

- 📸 **Vision-based product analysis** — upload a photo, get a structured materials breakdown
- ✅ **Deterministic stock matching** — availability logic is plain TypeScript, not AI, so it's testable and predictable
- 🔄 **Automatic model fallback** — if the primary Gemini model is unavailable or rate-limited, the app retries with the next one in line
- 📊 **Editable inventory dashboard** — adjust stock quantities and reset to seed data
- 🧪 **Unit-tested core logic** — Vitest coverage for the stock-checking and sanitization logic
- 🩺 **Built-in diagnostics** — `npm run check:gemini` verifies your API key and lists callable models

## Tech stack

| Layer | Technology |
| --- | --- |
| Framework | Next.js 16 (App Router), React 19, TypeScript |
| Styling | Tailwind CSS v4 |
| AI | Google Gemini API (`@google/genai`), vision-capable Flash models |
| Storage | JSON-backed inventory store (`data/inventory.json`) |
| Testing | Vitest |

## Setup

> **Note:** This project may already include a free Gemini API key so you can try the app quickly. That key is personal and has limited quota. **Do not rely on it.** If you are running this yourself, add your own key (and model if you want) in `.env.local`.

Needs Node.js 20.9 or newer.

```bash
npm install
copy .env.example .env.local
```

Open `.env.local` and add a key from [Google AI Studio](https://aistudio.google.com/apikey):

```
GEMINI_API_KEY=your_key_here
```

Check that the key works:

```bash
npm run check:gemini
```

Start the app:

```bash
npm run dev
```

Open http://localhost:3000. Restart the server after changing `.env.local`.

## Gemini models

The app uses **Google Gemini** (vision Flash models). Default: `gemini-flash-latest`.

If that model is missing or rate-limited, the app tries the next model automatically:

| Model | Notes |
| --- | --- |
| `gemini-flash-latest` | Default. Always points at a current Flash model. |
| `gemini-3.7-flash` | Latest Flash (vision). |
| `gemini-3.6-flash` | Previous Flash. |
| `gemini-3.5-flash` | Stable Flash. |
| `gemini-2.5-flash` | Widely available on the free tier. |
| `gemini-flash-lite-latest` | Faster / cheaper Lite alias. |
| `gemini-2.5-flash-lite` | Lite fallback. |

To pin one model yourself, add this to `.env.local` and restart:

```
GEMINI_MODEL=gemini-3.1-flash-lite
```

If analysis still fails:

1. Run `npm run check:gemini` — it lists models your key can call.
2. Copy one of those names into `GEMINI_MODEL`.
3. Restart `npm run dev`.

A 404 usually means the model name is not available for your key. A 429 means quota is exhausted — wait a minute or switch to a Lite model.

Full model list: [Gemini API models](https://ai.google.dev/gemini-api/docs/models).

## Project structure

```
src/
  app/
    page.tsx                 Product check
    inventory/page.tsx       Inventory editor
    api/analyze/             Upload image → AI → stock check
    api/inventory/           Read, update, reset stock
  components/                UI for upload, report, table, verdict
  lib/
    gemini.ts                Gemini call + model fallbacks
    sanitize.ts              Cleans the model JSON
    check.ts                 Stock status and verdict
    units.ts                 Unit conversion
    inventoryStore.ts        Reads/writes data/inventory.json
data/
  inventory.json             Current stock
  inventory.seed.json        Original quantities
```

## API

| Endpoint | Method | Purpose |
| --- | --- | --- |
| `/api/analyze` | POST | `multipart/form-data` with an `image` field |
| `/api/inventory` | GET | Current stock |
| `/api/inventory` | PUT | `{ "items": [{ "id": "...", "quantity": 0 }] }` |
| `/api/inventory/reset` | POST | Restore seed quantities |

Errors look like `{ "error": "..." }`.

## Try it

Seed stock is set so a resin clock-kit photo shows all three statuses: moulds and resin available, Clear Crystal short, Metal Leaf Charm at zero.

1. Upload a DIY resin flower-clock photo — expect a red verdict.
2. On **Inventory**, raise Clear Crystal and Metal Leaf Charm, then save.
3. Analyze the same photo again — the verdict turns green.
4. **Reset to seed data** puts stock back.

A photo with no product (scenery, a pet) returns a clear "no product" message instead of inventing materials.

## Scripts

```bash
npm test          # stock and sanitiser tests
npm run lint
npm run build
npm run check:gemini
```
