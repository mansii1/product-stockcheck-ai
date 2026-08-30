import { readInventory, updateQuantities } from "@/lib/inventoryStore";

function fail(error: string, status: number) {
  return Response.json({ error }, { status });
}

export async function GET() {
  try {
    return Response.json({ items: await readInventory() });
  } catch (error) {
    const message = error instanceof Error ? error.message : String(error);
    return fail(`Could not read the inventory data: ${message}`, 500);
  }
}

export async function PUT(request: Request) {
  let payload: unknown;
  try {
    payload = await request.json();
  } catch {
    return fail("Request body must be JSON.", 400);
  }

  const rawItems = (payload as { items?: unknown })?.items;
  if (!Array.isArray(rawItems)) {
    return fail('Expected a body of the shape { "items": [...] }.', 400);
  }

  const updates: { id: string; quantity: number }[] = [];
  const problems: string[] = [];

  rawItems.forEach((entry, index) => {
    const item = entry as { id?: unknown; quantity?: unknown };

    if (typeof item?.id !== "string" || !item.id) {
      problems.push(`items[${index}]: missing a string "id"`);
      return;
    }
    if (typeof item.quantity !== "number" || !Number.isFinite(item.quantity)) {
      problems.push(`items[${index}] (${item.id}): quantity must be a number`);
      return;
    }
    if (item.quantity < 0) {
      problems.push(`items[${index}] (${item.id}): quantity cannot be negative`);
      return;
    }
    updates.push({ id: item.id, quantity: item.quantity });
  });

  if (problems.length > 0) {
    return fail(problems.join("; "), 400);
  }

  try {
    return Response.json({ items: await updateQuantities(updates) });
  } catch (error) {
    const message = error instanceof Error ? error.message : String(error);
    return fail(message, 400);
  }
}
