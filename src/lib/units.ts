const UNIT_ALIASES: Record<string, string> = {
  piece: "piece",
  pieces: "piece",
  pc: "piece",
  pcs: "piece",
  unit: "piece",
  units: "piece",
  item: "piece",
  items: "piece",
  count: "piece",
  nos: "piece",

  set: "set",
  sets: "set",

  packet: "packet",
  packets: "packet",
  pack: "packet",
  packs: "packet",
  pkt: "packet",
  bag: "packet",
  bags: "packet",

  g: "g",
  gram: "g",
  grams: "g",
  gm: "g",
  gms: "g",
  gs: "g",

  kg: "kg",
  kgs: "kg",
  kilogram: "kg",
  kilograms: "kg",

  mg: "mg",
  milligram: "mg",
  milligrams: "mg",

  ml: "ml",
  milliliter: "ml",
  milliliters: "ml",
  millilitre: "ml",
  millilitres: "ml",

  l: "l",
  litre: "l",
  litres: "l",
  liter: "l",
  liters: "l",
};

const TO_BASE: Record<string, { dimension: "mass" | "volume"; factor: number }> = {
  mg: { dimension: "mass", factor: 0.001 },
  g: { dimension: "mass", factor: 1 },
  kg: { dimension: "mass", factor: 1000 },
  ml: { dimension: "volume", factor: 1 },
  l: { dimension: "volume", factor: 1000 },
};

export function normalizeUnit(raw: string | null | undefined): string {
  const cleaned = String(raw ?? "")
    .trim()
    .toLowerCase()
    .replace(/[.]/g, "");
  if (!cleaned) return "piece";
  return UNIT_ALIASES[cleaned] ?? cleaned;
}

export function convertQuantity(
  quantity: number,
  fromUnit: string,
  toUnit: string,
): number | null {
  const from = normalizeUnit(fromUnit);
  const to = normalizeUnit(toUnit);

  if (from === to) return quantity;

  const fromBase = TO_BASE[from];
  const toBase = TO_BASE[to];
  if (!fromBase || !toBase) return null;
  if (fromBase.dimension !== toBase.dimension) return null;

  return (quantity * fromBase.factor) / toBase.factor;
}

function tidy(quantity: number): number {
  return Math.round(quantity * 1000) / 1000;
}

export function formatQuantity(quantity: number, unit: string): string {
  const normalized = normalizeUnit(unit);
  const value = tidy(quantity);

  if (normalized === "g" && value >= 1000) return `${tidy(value / 1000)} kg`;
  if (normalized === "ml" && value >= 1000) return `${tidy(value / 1000)} l`;

  if (normalized === "piece" || normalized === "set" || normalized === "packet") {
    const plural = value === 1 ? normalized : `${normalized}s`;
    return `${value} ${plural}`;
  }

  return `${value} ${normalized}`;
}
