import type {
  InventoryItem,
  MaterialCheck,
  RequiredMaterial,
  Verdict,
} from "./types";
import { convertQuantity, formatQuantity, normalizeUnit } from "./units";

function checkMaterial(
  material: RequiredMaterial,
  inventoryById: Map<string, InventoryItem>,
): MaterialCheck {
  const item = material.matchedInventoryItemId
    ? inventoryById.get(material.matchedInventoryItemId)
    : undefined;

  if (!item) {
    return {
      name: material.name,
      requiredQuantity: material.quantity,
      requiredUnit: normalizeUnit(material.unit),
      availableQuantity: null,
      availableUnit: null,
      status: "NOT_AVAILABLE",
      note: material.note ?? "Not stocked in our inventory",
    };
  }

  const notes: string[] = [];
  if (material.note) notes.push(material.note);

  let requiredInStockUnit = convertQuantity(
    material.quantity,
    material.unit,
    item.unit,
  );

  if (requiredInStockUnit === null) {
    requiredInStockUnit = material.quantity;
    notes.push(
      `Unit mismatch: required in ${normalizeUnit(material.unit)}, stocked in ${item.unit} — compared as-is`,
    );
  }

  let status: MaterialCheck["status"];
  if (item.quantity <= 0) {
    status = "NOT_AVAILABLE";
  } else if (item.quantity < requiredInStockUnit) {
    status = "INSUFFICIENT";
  } else {
    status = "AVAILABLE";
  }

  return {
    name: item.name,
    requiredQuantity: requiredInStockUnit,
    requiredUnit: item.unit,
    availableQuantity: item.quantity,
    availableUnit: item.unit,
    status,
    note: notes.length > 0 ? notes.join(". ") : undefined,
  };
}

export function computeMaterialChecks(
  materials: RequiredMaterial[],
  inventory: InventoryItem[],
): MaterialCheck[] {
  const inventoryById = new Map(inventory.map((item) => [item.id, item]));
  return materials.map((material) => checkMaterial(material, inventoryById));
}

export function computeVerdict(checks: MaterialCheck[]): Verdict {
  if (checks.length === 0) {
    return {
      canProvide: false,
      summary: "Product cannot be provided currently",
      reasons: [
        "Could not determine the raw materials required for this product from the image.",
      ],
    };
  }

  const blocking = checks.filter((check) => check.status !== "AVAILABLE");

  if (blocking.length === 0) {
    return {
      canProvide: true,
      summary: "Product can be provided",
      reasons: ["All required items are available in sufficient quantity."],
    };
  }

  const reasons = blocking.map((check) => {
    const required = formatQuantity(check.requiredQuantity, check.requiredUnit);

    if (check.availableQuantity === null) {
      return `${check.name}: not stocked in our inventory (need ${required}).`;
    }
    if (check.availableQuantity <= 0) {
      return `${check.name}: out of stock (need ${required}).`;
    }
    const available = formatQuantity(
      check.availableQuantity,
      check.availableUnit ?? check.requiredUnit,
    );
    return `${check.name}: need ${required}, only ${available} in stock.`;
  });

  return {
    canProvide: false,
    summary: "Product cannot be provided currently",
    reasons,
  };
}
