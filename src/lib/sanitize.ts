import type {
  CatalogEntry,
  Confidence,
  ProductAnalysis,
  RequiredMaterial,
} from "./types";

const MAX_MATERIALS = 25;
const MAX_COMPONENTS = 30;

const CONFIDENCE_VALUES: readonly Confidence[] = ["high", "medium", "low"];

function asString(value: unknown, fallback = ""): string {
  return typeof value === "string" && value.trim() ? value.trim() : fallback;
}

function asStringArray(value: unknown, limit: number): string[] {
  if (!Array.isArray(value)) return [];
  return value
    .filter((entry): entry is string => typeof entry === "string")
    .map((entry) => entry.trim())
    .filter(Boolean)
    .slice(0, limit);
}

function asConfidence(value: unknown): Confidence {
  return CONFIDENCE_VALUES.includes(value as Confidence)
    ? (value as Confidence)
    : "medium";
}

function sanitizeMaterial(
  raw: unknown,
  validIds: Set<string>,
): RequiredMaterial | null {
  if (!raw || typeof raw !== "object") return null;

  const entry = raw as Record<string, unknown>;
  const name = asString(entry.name);
  if (!name) return null;

  const notes: string[] = [];
  const existingNote = asString(entry.note);
  if (existingNote) notes.push(existingNote);

  let quantity = typeof entry.quantity === "number" ? entry.quantity : Number.NaN;
  if (!Number.isFinite(quantity) || quantity <= 0) {
    quantity = 1;
    notes.push("Quantity not determinable from the image; assumed 1");
  }

  const rawId = asString(entry.matchedInventoryItemId);
  const matchedInventoryItemId =
    rawId && validIds.has(rawId) ? rawId : null;

  return {
    name,
    quantity,
    unit: asString(entry.unit, "piece"),
    matchedInventoryItemId,
    note: notes.length > 0 ? notes.join(". ") : undefined,
  };
}

export function sanitizeAnalysis(
  raw: unknown,
  catalog: CatalogEntry[],
): ProductAnalysis {
  const source = (raw && typeof raw === "object" ? raw : {}) as Record<
    string,
    unknown
  >;
  const validIds = new Set(catalog.map((entry) => entry.id));

  const materials = Array.isArray(source.requiredMaterials)
    ? source.requiredMaterials
        .slice(0, MAX_MATERIALS)
        .map((entry) => sanitizeMaterial(entry, validIds))
        .filter((entry): entry is RequiredMaterial => entry !== null)
    : [];

  return {
    isProductIdentified: source.isProductIdentified !== false,
    productName: asString(source.productName, "Unidentified product"),
    productType: asString(source.productType, "Unknown"),
    description: asString(
      source.description,
      "No description was returned for this image.",
    ),
    identifiedComponents: asStringArray(
      source.identifiedComponents,
      MAX_COMPONENTS,
    ),
    confidence: asConfidence(source.confidence),
    confidenceNotes: asString(source.confidenceNotes),
    requiredMaterials: materials,
  };
}
