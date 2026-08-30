import { describe, expect, it } from "vitest";

import { computeMaterialChecks, computeVerdict } from "@/lib/check";
import { sanitizeAnalysis } from "@/lib/sanitize";
import type { CatalogEntry, InventoryItem, RequiredMaterial } from "@/lib/types";
import { convertQuantity, formatQuantity, normalizeUnit } from "@/lib/units";

const INVENTORY: InventoryItem[] = [
  { id: "clock-mould", name: "Clock Mould", quantity: 5, unit: "piece" },
  { id: "flower-mould", name: "Flower Mould", quantity: 2, unit: "piece" },
  { id: "clock-machine", name: "Clock Machine", quantity: 10, unit: "piece" },
  { id: "art-resin", name: "Art Resin", quantity: 1000, unit: "g" },
  { id: "clear-crystal", name: "Clear Crystal", quantity: 100, unit: "g" },
  { id: "metal-leaf-charm", name: "Metal Leaf Charm", quantity: 0, unit: "packet" },
];

const FLOWER_CLOCK_MATERIALS: RequiredMaterial[] = [
  { name: "Clock Mould", quantity: 1, unit: "piece", matchedInventoryItemId: "clock-mould" },
  { name: "Flower Mould", quantity: 1, unit: "piece", matchedInventoryItemId: "flower-mould" },
  { name: "Clock Machine", quantity: 1, unit: "piece", matchedInventoryItemId: "clock-machine" },
  { name: "Art Resin", quantity: 600, unit: "g", matchedInventoryItemId: "art-resin" },
  { name: "Clear Crystal", quantity: 250, unit: "g", matchedInventoryItemId: "clear-crystal" },
  { name: "Metal Leaf Charm", quantity: 2, unit: "packet", matchedInventoryItemId: "metal-leaf-charm" },
];

describe("the worked example from the task brief", () => {
  const checks = computeMaterialChecks(FLOWER_CLOCK_MATERIALS, INVENTORY);
  const byName = Object.fromEntries(checks.map((check) => [check.name, check]));

  it("marks items with enough stock as available", () => {
    expect(byName["Clock Mould"].status).toBe("AVAILABLE");
    expect(byName["Flower Mould"].status).toBe("AVAILABLE");
    expect(byName["Clock Machine"].status).toBe("AVAILABLE");
    // 600 g needed against 1 kg in stock.
    expect(byName["Art Resin"].status).toBe("AVAILABLE");
  });

  it("marks partial stock as insufficient", () => {
    expect(byName["Clear Crystal"].status).toBe("INSUFFICIENT");
    expect(byName["Clear Crystal"].availableQuantity).toBe(100);
  });

  it("marks zero stock as not available rather than insufficient", () => {
    expect(byName["Metal Leaf Charm"].status).toBe("NOT_AVAILABLE");
    expect(byName["Metal Leaf Charm"].availableQuantity).toBe(0);
  });

  it("cannot provide the product, and says which items are to blame", () => {
    const verdict = computeVerdict(checks);
    expect(verdict.canProvide).toBe(false);
    expect(verdict.summary).toBe("Product cannot be provided currently");
    expect(verdict.reasons).toHaveLength(2);
    expect(verdict.reasons.join(" ")).toContain("Clear Crystal");
    expect(verdict.reasons.join(" ")).toContain("Metal Leaf Charm");
  });

  it("can provide the product once the blocking stock is topped up", () => {
    const restocked = INVENTORY.map((item) =>
      item.id === "clear-crystal"
        ? { ...item, quantity: 500 }
        : item.id === "metal-leaf-charm"
          ? { ...item, quantity: 5 }
          : item,
    );
    const verdict = computeVerdict(
      computeMaterialChecks(FLOWER_CLOCK_MATERIALS, restocked),
    );
    expect(verdict.canProvide).toBe(true);
    expect(verdict.summary).toBe("Product can be provided");
  });
});

describe("materials we do not stock", () => {
  it("is not available, and is reported as unstocked rather than out of stock", () => {
    const [check] = computeMaterialChecks(
      [
        {
          name: "Gold Leaf Sheet",
          quantity: 3,
          unit: "piece",
          matchedInventoryItemId: null,
        },
      ],
      INVENTORY,
    );

    expect(check.status).toBe("NOT_AVAILABLE");
    expect(check.availableQuantity).toBeNull();
    expect(computeVerdict([check]).reasons[0]).toContain("not stocked");
  });
});

describe("unit handling", () => {
  it("normalises the spellings a language model tends to produce", () => {
    expect(normalizeUnit("Pcs")).toBe("piece");
    expect(normalizeUnit("grams")).toBe("g");
    expect(normalizeUnit("Packets")).toBe("packet");
    expect(normalizeUnit("")).toBe("piece");
  });

  it("converts across a dimension so kg and g compare correctly", () => {
    expect(convertQuantity(1.5, "kg", "g")).toBe(1500);
    expect(convertQuantity(250, "ml", "l")).toBe(0.25);
  });

  it("refuses to convert between incomparable dimensions", () => {
    expect(convertQuantity(2, "packet", "g")).toBeNull();
  });

  it("compares correctly when the model answers in kg but stock is in g", () => {
    const [check] = computeMaterialChecks(
      [
        {
          name: "Art Resin",
          quantity: 1.5,
          unit: "kg",
          matchedInventoryItemId: "art-resin",
        },
      ],
      INVENTORY,
    );
    // 1.5 kg required, 1000 g in stock.
    expect(check.status).toBe("INSUFFICIENT");
    expect(check.requiredQuantity).toBe(1500);
  });

  it("flags a mismatch instead of silently comparing unrelated units", () => {
    const [check] = computeMaterialChecks(
      [
        {
          name: "Clear Crystal",
          quantity: 2,
          unit: "packet",
          matchedInventoryItemId: "clear-crystal",
        },
      ],
      INVENTORY,
    );
    expect(check.note).toContain("Unit mismatch");
  });

  it("formats quantities the way a human would read them", () => {
    expect(formatQuantity(1000, "g")).toBe("1 kg");
    expect(formatQuantity(600, "g")).toBe("600 g");
    expect(formatQuantity(1, "piece")).toBe("1 piece");
    expect(formatQuantity(2, "packet")).toBe("2 packets");
  });
});

describe("sanitising the model's response", () => {
  const catalog: CatalogEntry[] = INVENTORY.map(({ id, name, unit }) => ({
    id,
    name,
    unit,
  }));

  it("drops a catalog id the model invented, so it reads as unstocked", () => {
    const result = sanitizeAnalysis(
      {
        isProductIdentified: true,
        productName: "Kit",
        requiredMaterials: [
          {
            name: "Mystery Item",
            quantity: 1,
            unit: "piece",
            matchedInventoryItemId: "does-not-exist",
          },
        ],
      },
      catalog,
    );
    expect(result.requiredMaterials[0].matchedInventoryItemId).toBeNull();
  });

  it("replaces an unusable quantity with 1 and records why", () => {
    const result = sanitizeAnalysis(
      {
        isProductIdentified: true,
        requiredMaterials: [
          {
            name: "Art Resin",
            quantity: 0,
            unit: "g",
            matchedInventoryItemId: "art-resin",
          },
        ],
      },
      catalog,
    );
    expect(result.requiredMaterials[0].quantity).toBe(1);
    expect(result.requiredMaterials[0].note).toContain("assumed 1");
  });

  it("survives a malformed response without throwing", () => {
    const result = sanitizeAnalysis({ nonsense: true }, catalog);
    expect(result.requiredMaterials).toEqual([]);
    expect(result.confidence).toBe("medium");
    expect(result.productName).toBe("Unidentified product");
  });

  it("keeps isProductIdentified false when the model reports no product", () => {
    const result = sanitizeAnalysis(
      { isProductIdentified: false, confidenceNotes: "Just a landscape." },
      catalog,
    );
    expect(result.isProductIdentified).toBe(false);
  });
});

describe("when no materials could be determined", () => {
  it("refuses to claim the product can be provided", () => {
    const verdict = computeVerdict([]);
    expect(verdict.canProvide).toBe(false);
    expect(verdict.reasons[0]).toContain("Could not determine");
  });
});
