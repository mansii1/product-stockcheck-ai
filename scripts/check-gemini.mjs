/**
 * Verifies your Gemini setup without starting the app.
 *
 *   npm run check:gemini
 *
 * Confirms the API key works, lists the models your key can call, and says
 * whether the model this app is configured to use is among them.
 */
import { readFileSync } from "node:fs";
import path from "node:path";

import { GoogleGenAI } from "@google/genai";

const DEFAULT_MODEL = "gemini-flash-latest";

const FALLBACK_MODELS = [
  "gemini-flash-latest",
  "gemini-3.7-flash",
  "gemini-3.6-flash",
  "gemini-3.5-flash",
  "gemini-2.5-flash",
  "gemini-flash-lite-latest",
  "gemini-2.5-flash-lite",
];

/** Minimal .env.local reader — avoids depending on a runtime flag or package. */
function loadEnvLocal() {
  try {
    const raw = readFileSync(path.join(process.cwd(), ".env.local"), "utf8");
    for (const line of raw.split(/\r?\n/)) {
      const match = /^\s*([A-Z0-9_]+)\s*=\s*(.*)$/.exec(line);
      if (!match) continue;
      const value = match[2].trim().replace(/^["']|["']$/g, "");
      if (value && !process.env[match[1]]) process.env[match[1]] = value;
    }
  } catch {
    // No .env.local — fall through to the missing-key message below.
  }
}

loadEnvLocal();

const apiKey = process.env.GEMINI_API_KEY?.trim();
if (!apiKey) {
  console.error(
    "\n  GEMINI_API_KEY is not set.\n" +
    "  Copy .env.example to .env.local and add a key from https://aistudio.google.com/apikey\n",
  );
  process.exit(1);
}

const configured = process.env.GEMINI_MODEL?.trim() || DEFAULT_MODEL;
const ai = new GoogleGenAI({ apiKey });

try {
  const pager = await ai.models.list();

  const usable = [];
  for await (const model of pager) {
    if (model.supportedActions?.includes("generateContent")) {
      usable.push(model.name?.replace(/^models\//, "") ?? "");
    }
  }

  console.log(`\n  API key works. ${usable.length} usable model(s).\n`);

  const flash = usable.filter((name) => name.includes("flash")).slice(0, 12);
  if (flash.length > 0) {
    console.log("  Vision-capable Flash models you can use:");
    for (const name of flash) console.log(`    - ${name}`);
    console.log("");
  }

  if (usable.includes(configured)) {
    console.log(`  Configured model "${configured}" is available.\n`);
  } else {
    console.log(
      `  Note: "${configured}" was not in the list. It may still work if it is\n` +
        "  an alias. If analysis fails, set GEMINI_MODEL in .env.local to one\n" +
        "  of the models above. The app also tries these fallbacks automatically:\n",
    );
    for (const name of FALLBACK_MODELS) console.log(`    - ${name}`);
    console.log("");
  }
} catch (error) {
  const status = error?.status;
  if (status === 400 || status === 401 || status === 403) {
    console.error("\n  Gemini rejected the API key. Check GEMINI_API_KEY in .env.local.\n");
  } else {
    console.error(`\n  Could not reach Gemini: ${error?.message ?? error}\n`);
  }
  process.exit(1);
}
