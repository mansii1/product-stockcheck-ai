export type Unit = "piece" | "set" | "packet" | "g" | "ml";

export type StockStatus = "AVAILABLE" | "INSUFFICIENT" | "NOT_AVAILABLE";

export type Confidence = "high" | "medium" | "low";

export interface InventoryItem {
  id: string;
  name: string;
  quantity: number;
  unit: Unit;
}

/** Catalog sent to the AI (no stock quantities). */
export interface CatalogEntry {
  id: string;
  name: string;
  unit: Unit;
}

export interface RequiredMaterial {
  name: string;
  quantity: number;
  unit: string;
  matchedInventoryItemId: string | null;
  note?: string;
}

export interface ProductAnalysis {
  isProductIdentified: boolean;
  productName: string;
  productType: string;
  description: string;
  identifiedComponents: string[];
  confidence: Confidence;
  confidenceNotes: string;
  requiredMaterials: RequiredMaterial[];
}

export type AnalysisReport = Omit<
  ProductAnalysis,
  "requiredMaterials" | "isProductIdentified"
>;

export interface MaterialCheck {
  name: string;
  requiredQuantity: number;
  requiredUnit: string;
  availableQuantity: number | null;
  availableUnit: string | null;
  status: StockStatus;
  note?: string;
}

export interface Verdict {
  canProvide: boolean;
  summary: string;
  reasons: string[];
}

export interface AnalyzeResponse {
  report: AnalysisReport;
  materials: MaterialCheck[];
  verdict: Verdict;
}
