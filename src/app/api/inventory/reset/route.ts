import { resetInventory } from "@/lib/inventoryStore";

export async function POST() {
  try {
    return Response.json({ items: await resetInventory() });
  } catch (error) {
    const message = error instanceof Error ? error.message : String(error);
    return Response.json(
      { error: `Could not reset the inventory: ${message}` },
      { status: 500 },
    );
  }
}
