import { GoogleGenAI, Type, type Schema } from "@google/genai";

import { sanitizeAnalysis } from "./sanitize";
import type { CatalogEntry, ProductAnalysis } from "./types";

const DEFAULT_MODEL = "gemini-flash-latest";

/** Tried in order if the configured model is unavailable or rate-limited. */
const FALLBACK_MODELS = [
  "gemini-flash-latest",
  "gemini-3.7-flash",
  "gemini-3.6-flash",
  "gemini-3.5-flash",
  "gemini-2.5-flash",
  "gemini-flash-lite-latest",
  "gemini-2.5-flash-lite",
];

export class GeminiConfigError extends Error { }
export class GeminiRequestError extends Error {
  constructor(
    message: string,
    readonly status: number,
  ) {
    super(message);
  }
}

const SYSTEM_INSTRUCTION = `
You are a product analyst for a craft-supplies company's customer-support team.

A customer sends a photo of a product they want. You inspect the photo and
produce a structured report: what the product is, which components are visible,
and which raw materials are needed to make or supply ONE unit of it.

You are also given the company's inventory catalog. For every required material,
decide whether it corresponds to a catalog item. Match on meaning, not on exact
spelling — tolerate synonyms, word order, and plurals ("clock movement" is a
"Clock Machine (Movement)"; "epoxy" is "Art Resin"). Reference the catalog item
by its exact id, and express the required quantity in that item's unit.

Never invent a catalog id. If a required material has no reasonable match in the
catalog, still list the material and set matchedInventoryItemId to null — the
support team needs to know about materials we do not stock.

Be honest about uncertainty. Photos rarely state exact quantities, so estimate
sensibly and say in confidenceNotes what you estimated rather than guessed.
`.trim();

const ANALYSIS_SCHEMA: Schema = {
  type: Type.OBJECT,
  properties: {
    isProductIdentified: {
      type: Type.BOOLEAN,
      description:
        "False if the image shows no recognisable product (e.g. scenery, a person, a blank wall).",
    },
    productName: {
      type: Type.STRING,
      description: 'Specific product name, e.g. "DIY 3D Flower Clock Kit".',
    },
    productType: {
      type: Type.STRING,
      description: 'Broad category, e.g. "Resin craft kit".',
    },
    description: {
      type: Type.STRING,
      description:
        "2-4 sentences describing what you understand from the image, including any size or quantity information visible.",
    },
    identifiedComponents: {
      type: Type.ARRAY,
      description: "Main items or parts visible in the image.",
      items: { type: Type.STRING },
    },
    confidence: {
      type: Type.STRING,
      enum: ["high", "medium", "low"],
      description: "Overall confidence in this identification.",
    },
    confidenceNotes: {
      type: Type.STRING,
      description:
        "What is uncertain: estimated quantities, materials inferred rather than seen, anything obscured.",
    },
    requiredMaterials: {
      type: Type.ARRAY,
      description: "Raw materials needed to supply one unit of this product.",
      items: {
        type: Type.OBJECT,
        properties: {
          name: { type: Type.STRING },
          quantity: {
            type: Type.NUMBER,
            description: "A single number, never a range or text.",
          },
          unit: {
            type: Type.STRING,
            description:
              "The catalog item's unit when matched, otherwise a sensible unit.",
          },
          matchedInventoryItemId: {
            type: Type.STRING,
            nullable: true,
            description: "An exact catalog id, or null when nothing matches.",
          },
          note: {
            type: Type.STRING,
            nullable: true,
            description: 'Optional caveat, e.g. "quantity estimated from image".',
          },
        },
        required: ["name", "quantity", "unit", "matchedInventoryItemId"],
      },
    },
  },
  required: [
    "isProductIdentified",
    "productName",
    "productType",
    "description",
    "identifiedComponents",
    "confidence",
    "confidenceNotes",
    "requiredMaterials",
  ],
};

function buildPrompt(catalog: CatalogEntry[]): string {
  return `
Analyze the attached product image.

INVENTORY CATALOG (JSON):
${JSON.stringify(catalog, null, 2)}

Produce:
1. The product's name and type. If the image shows no identifiable product, set
   isProductIdentified to false, explain why in confidenceNotes, and return an
   empty requiredMaterials array.
2. identifiedComponents — the main items or parts you can see in the image.
3. description — 2-4 sentences on what you understand from the image, including
   any quantity or size information you can read or reasonably infer.
4. requiredMaterials — everything needed to supply ONE unit of this product.
   For each material give a name, a numeric quantity, a unit, and
   matchedInventoryItemId (an exact id from the catalog above, or null).
   When matched, express the quantity in that catalog item's unit.
5. confidence and confidenceNotes.
`.trim();
}

function getConfiguredModel(): string {
  return process.env.GEMINI_MODEL?.trim() || DEFAULT_MODEL;
}

function modelQueue(): string[] {
  const preferred = getConfiguredModel();
  return [preferred, ...FALLBACK_MODELS.filter((model) => model !== preferred)];
}

function createClient(): GoogleGenAI {
  const apiKey = process.env.GEMINI_API_KEY?.trim();
  if (!apiKey) {
    throw new GeminiConfigError(
      "GEMINI_API_KEY is not set. Copy .env.example to .env.local, add your key from https://aistudio.google.com/apikey, then restart the dev server.",
    );
  }
  return new GoogleGenAI({ apiKey });
}

function isRetryableModelError(error: unknown): boolean {
  const status = (error as { status?: number })?.status;
  return status === 404 || status === 429;
}

function toRequestError(error: unknown): GeminiRequestError {
  const status = (error as { status?: number })?.status;
  const message = error instanceof Error ? error.message : String(error);

  if (status === 400 || status === 401 || status === 403) {
    return new GeminiRequestError(
      "Gemini rejected the API key. Check GEMINI_API_KEY in .env.local and restart the dev server.",
      500,
    );
  }
  if (status === 404) {
    return new GeminiRequestError(
      `Model "${getConfiguredModel()}" is not available for this API key. Set GEMINI_MODEL in .env.local to another vision model (see README) or run \`npm run check:gemini\`.`,
      500,
    );
  }
  if (status === 429) {
    return new GeminiRequestError(
      "Gemini is rate-limited or the free-tier quota is exhausted. Wait a minute and try again.",
      503,
    );
  }
  return new GeminiRequestError(`AI analysis failed: ${message}`, 502);
}

export async function analyzeProductImage(
  imageBase64: string,
  mimeType: string,
  catalog: CatalogEntry[],
): Promise<ProductAnalysis> {
  const ai = createClient();
  const request = {
    contents: [
      {
        role: "user" as const,
        parts: [
          { inlineData: { mimeType, data: imageBase64 } },
          { text: buildPrompt(catalog) },
        ],
      },
    ],
    config: {
      systemInstruction: SYSTEM_INSTRUCTION,
      responseMimeType: "application/json",
      responseSchema: ANALYSIS_SCHEMA,
      temperature: 0.2,
    },
  };

  let rawText: string | undefined;
  let lastError: unknown;

  for (const model of modelQueue()) {
    try {
      const response = await ai.models.generateContent({ model, ...request });
      rawText = response.text;
      lastError = undefined;
      break;
    } catch (error) {
      lastError = error;
      if (isRetryableModelError(error)) continue;
      throw toRequestError(error);
    }
  }

  if (lastError) throw toRequestError(lastError);

  if (!rawText) {
    throw new GeminiRequestError(
      "Gemini returned an empty response. The image may have been blocked — try a different photo.",
      502,
    );
  }

  let parsed: unknown;
  try {
    parsed = JSON.parse(rawText);
  } catch {
    throw new GeminiRequestError(
      "Gemini returned a response that was not valid JSON.",
      502,
    );
  }

  return sanitizeAnalysis(parsed, catalog);
}
