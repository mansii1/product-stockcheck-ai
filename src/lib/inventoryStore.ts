import { promises as fs } from "node:fs";
import path from "node:path";

import type { CatalogEntry, InventoryItem, Unit } from "./types";

const DATA_DIR = path.join(process.cwd(), "data");
const LIVE_FILE = path.join(DATA_DIR, "inventory.json");
const SEED_FILE = path.join(DATA_DIR, "inventory.seed.json");

const VALID_UNITS: readonly Unit[] = ["piece", "set", "packet", "g", "ml"];

function parseInventory(raw: string): InventoryItem[] {
  const parsed: unknown = JSON.parse(raw);
  if (!Array.isArray(parsed)) {
    throw new Error("Inventory file must contain a JSON array.");
  }

  return parsed.map((entry, index) => {
    const item = entry as Partial<InventoryItem>;
    if (typeof item?.id !== "string" || !item.id) {
      throw new Error(`Inventory entry ${index} is missing a string "id".`);
    }
    if (typeof item.name !== "string" || !item.name) {
      throw new Error(`Inventory item "${item.id}" is missing a "name".`);
    }
    if (typeof item.quantity !== "number" || !Number.isFinite(item.quantity)) {
      throw new Error(`Inventory item "${item.id}" has a non-numeric quantity.`);
    }
    if (!VALID_UNITS.includes(item.unit as Unit)) {
      throw new Error(
        `Inventory item "${item.id}" has unit "${item.unit}"; expected one of ${VALID_UNITS.join(", ")}.`,
      );
    }
    return {
      id: item.id,
      name: item.name,
      quantity: item.quantity,
      unit: item.unit as Unit,
    };
  });
}

export async function readInventory(): Promise<InventoryItem[]> {
  try {
    return parseInventory(await fs.readFile(LIVE_FILE, "utf8"));
  } catch (error) {
    const isMissing =
      (error as NodeJS.ErrnoException)?.code === "ENOENT";
    if (!isMissing) throw error;

    const seeded = parseInventory(await fs.readFile(SEED_FILE, "utf8"));
    await writeInventory(seeded);
    return seeded;
  }
}

async function writeInventory(items: InventoryItem[]): Promise<void> {
  await fs.mkdir(DATA_DIR, { recursive: true });
  await fs.writeFile(LIVE_FILE, `${JSON.stringify(items, null, 2)}\n`, "utf8");
}

export async function resetInventory(): Promise<InventoryItem[]> {
  const seeded = parseInventory(await fs.readFile(SEED_FILE, "utf8"));
  await writeInventory(seeded);
  return seeded;
}

export async function updateQuantities(
  updates: { id: string; quantity: number }[],
): Promise<InventoryItem[]> {
  const items = await readInventory();
  const byId = new Map(items.map((item) => [item.id, item]));

  const unknownIds: string[] = [];
  for (const update of updates) {
    const item = byId.get(update.id);
    if (!item) {
      unknownIds.push(update.id);
      continue;
    }
    item.quantity = update.quantity;
  }

  if (unknownIds.length > 0) {
    throw new Error(`Unknown inventory item id(s): ${unknownIds.join(", ")}`);
  }

  await writeInventory(items);
  return items;
}

export function toCatalog(items: InventoryItem[]): CatalogEntry[] {
  return items.map(({ id, name, unit }) => ({ id, name, unit }));
}
