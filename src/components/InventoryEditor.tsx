"use client";

import { useEffect, useState } from "react";

import type { InventoryItem } from "@/lib/types";

type Feedback = { kind: "ok" | "error"; message: string };

export default function InventoryEditor() {
  const [items, setItems] = useState<InventoryItem[]>([]);
  const [drafts, setDrafts] = useState<Record<string, string>>({});
  const [isLoading, setIsLoading] = useState(true);
  const [isSaving, setIsSaving] = useState(false);
  const [feedback, setFeedback] = useState<Feedback | null>(null);

  function apply(next: InventoryItem[]) {
    setItems(next);
    setDrafts(
      Object.fromEntries(next.map((item) => [item.id, String(item.quantity)])),
    );
  }

  useEffect(() => {
    let cancelled = false;

    (async () => {
      try {
        const response = await fetch("/api/inventory");
        const payload = await response.json().catch(() => null);
        if (cancelled) return;

        if (!response.ok) {
          setFeedback({
            kind: "error",
            message: payload?.error ?? "Could not load the inventory.",
          });
          return;
        }
        apply(payload.items as InventoryItem[]);
      } catch {
        if (!cancelled) {
          setFeedback({
            kind: "error",
            message: "Could not reach the server to load the inventory.",
          });
        }
      } finally {
        if (!cancelled) setIsLoading(false);
      }
    })();

    return () => {
      cancelled = true;
    };
  }, []);

  const isDirty = items.some(
    (item) => drafts[item.id] !== String(item.quantity),
  );
  const invalid = items.filter((item) => {
    const value = Number(drafts[item.id]);
    return drafts[item.id]?.trim() === "" || !Number.isFinite(value) || value < 0;
  });

  async function save() {
    if (invalid.length > 0) {
      setFeedback({
        kind: "error",
        message: "Quantities must be numbers of zero or more.",
      });
      return;
    }

    setIsSaving(true);
    setFeedback(null);

    try {
      const response = await fetch("/api/inventory", {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          items: items.map((item) => ({
            id: item.id,
            quantity: Number(drafts[item.id]),
          })),
        }),
      });
      const payload = await response.json().catch(() => null);

      if (!response.ok) {
        setFeedback({
          kind: "error",
          message: payload?.error ?? "Could not save the inventory.",
        });
        return;
      }

      apply(payload.items as InventoryItem[]);
      setFeedback({ kind: "ok", message: "Stock levels saved." });
    } catch {
      setFeedback({
        kind: "error",
        message: "Could not reach the server to save changes.",
      });
    } finally {
      setIsSaving(false);
    }
  }

  async function reset() {
    if (!window.confirm("Restore the original seed quantities?")) return;

    setIsSaving(true);
    setFeedback(null);

    try {
      const response = await fetch("/api/inventory/reset", { method: "POST" });
      const payload = await response.json().catch(() => null);

      if (!response.ok) {
        setFeedback({
          kind: "error",
          message: payload?.error ?? "Could not reset the inventory.",
        });
        return;
      }

      apply(payload.items as InventoryItem[]);
      setFeedback({ kind: "ok", message: "Inventory restored to seed data." });
    } catch {
      setFeedback({
        kind: "error",
        message: "Could not reach the server to reset the inventory.",
      });
    } finally {
      setIsSaving(false);
    }
  }

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-semibold text-slate-900">Inventory</h1>
        <p className="mt-1 text-sm text-slate-600">
          Current stock for every item we can supply. Edit a quantity here, then
          run a product check again to see how the availability changes.
        </p>
      </div>

      {feedback && (
        <div
          role="status"
          className={`rounded-xl border p-4 text-sm ${
            feedback.kind === "ok"
              ? "border-emerald-200 bg-emerald-50 text-emerald-900"
              : "border-rose-200 bg-rose-50 text-rose-900"
          }`}
        >
          {feedback.message}
        </div>
      )}

      <section className="rounded-xl border border-slate-200 bg-white">
        {isLoading ? (
          <p className="px-6 py-8 text-sm text-slate-500">Loading inventory…</p>
        ) : items.length === 0 ? (
          <p className="px-6 py-8 text-sm text-slate-500">
            No inventory items found.
          </p>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead>
                <tr className="border-b border-slate-200 text-left text-xs tracking-wide text-slate-500 uppercase">
                  <th className="px-6 py-3 font-semibold">Item</th>
                  <th className="px-6 py-3 font-semibold">Unit</th>
                  <th className="px-6 py-3 font-semibold">Quantity in stock</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {items.map((item) => {
                  const draft = drafts[item.id] ?? "";
                  const value = Number(draft);
                  const isInvalid =
                    draft.trim() === "" || !Number.isFinite(value) || value < 0;

                  return (
                    <tr key={item.id}>
                      <td className="px-6 py-3 font-medium text-slate-900">
                        {item.name}
                      </td>
                      <td className="px-6 py-3 text-slate-500">{item.unit}</td>
                      <td className="px-6 py-3">
                        <input
                          type="number"
                          min={0}
                          step="any"
                          inputMode="decimal"
                          aria-label={`Quantity of ${item.name}`}
                          value={draft}
                          disabled={isSaving}
                          onChange={(event) =>
                            setDrafts((current) => ({
                              ...current,
                              [item.id]: event.target.value,
                            }))
                          }
                          className={`w-32 rounded-md border px-3 py-1.5 text-slate-900 focus:ring-2 focus:ring-slate-900/10 focus:outline-none disabled:bg-slate-50 ${
                            isInvalid ? "border-rose-400" : "border-slate-300"
                          }`}
                        />
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
      </section>

      <div className="flex flex-wrap items-center gap-3">
        <button
          type="button"
          onClick={save}
          disabled={!isDirty || isSaving || invalid.length > 0}
          className="rounded-md bg-slate-900 px-5 py-2.5 text-sm font-semibold text-white transition hover:bg-slate-800 disabled:cursor-not-allowed disabled:bg-slate-300"
        >
          {isSaving ? "Saving…" : "Save changes"}
        </button>
        <button
          type="button"
          onClick={reset}
          disabled={isSaving || isLoading}
          className="rounded-md border border-slate-300 bg-white px-5 py-2.5 text-sm font-medium text-slate-700 transition hover:bg-slate-50 disabled:cursor-not-allowed disabled:opacity-50"
        >
          Reset to seed data
        </button>
        {isDirty && !isSaving && (
          <span className="text-sm text-slate-500">Unsaved changes</span>
        )}
      </div>
    </div>
  );
}
