import { computeMaterialChecks, computeVerdict } from "@/lib/check";
import {
  GeminiConfigError,
  GeminiRequestError,
  analyzeProductImage,
} from "@/lib/gemini";
import { readInventory, toCatalog } from "@/lib/inventoryStore";
import type { AnalyzeResponse } from "@/lib/types";

export const maxDuration = 60;

const ACCEPTED_TYPES = ["image/jpeg", "image/png", "image/webp"];
const MAX_BYTES = 8 * 1024 * 1024;

function fail(error: string, status: number) {
  return Response.json({ error }, { status });
}

export async function POST(request: Request) {
  let file: File;
  try {
    const formData = await request.formData();
    const value = formData.get("image");
    if (!(value instanceof File)) {
      return fail('Attach the photo as a form field named "image".', 400);
    }
    file = value;
  } catch {
    return fail("Could not read the upload. Expected multipart/form-data.", 400);
  }

  if (!ACCEPTED_TYPES.includes(file.type)) {
    return fail(
      `Unsupported image type "${file.type || "unknown"}". Upload a JPEG, PNG or WebP.`,
      400,
    );
  }
  if (file.size > MAX_BYTES) {
    return fail(
      `Image is ${(file.size / 1024 / 1024).toFixed(1)} MB. Please upload an image under 8 MB.`,
      400,
    );
  }
  if (file.size === 0) {
    return fail("The uploaded file is empty.", 400);
  }

  let inventory;
  try {
    inventory = await readInventory();
  } catch (error) {
    const message = error instanceof Error ? error.message : String(error);
    return fail(`Could not read the inventory data: ${message}`, 500);
  }

  const imageBase64 = Buffer.from(await file.arrayBuffer()).toString("base64");

  let analysis;
  try {
    analysis = await analyzeProductImage(
      imageBase64,
      file.type,
      toCatalog(inventory),
    );
  } catch (error) {
    if (error instanceof GeminiConfigError) return fail(error.message, 500);
    if (error instanceof GeminiRequestError) {
      return fail(error.message, error.status);
    }
    const message = error instanceof Error ? error.message : String(error);
    return fail(`AI analysis failed: ${message}`, 502);
  }

  if (!analysis.isProductIdentified) {
    const detail = analysis.confidenceNotes
      ? ` ${analysis.confidenceNotes}`
      : "";
    return fail(
      `Could not identify a product in this image.${detail} Try a clearer photo of the product itself.`,
      422,
    );
  }

  const materials = computeMaterialChecks(analysis.requiredMaterials, inventory);
  const verdict = computeVerdict(materials);

  const body: AnalyzeResponse = {
    report: {
      productName: analysis.productName,
      productType: analysis.productType,
      description: analysis.description,
      identifiedComponents: analysis.identifiedComponents,
      confidence: analysis.confidence,
      confidenceNotes: analysis.confidenceNotes,
    },
    materials,
    verdict,
  };

  return Response.json(body);
}
