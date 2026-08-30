import type { StockStatus } from "@/lib/types";

const STYLES: Record<StockStatus, { label: string; className: string }> = {
  AVAILABLE: {
    label: "Available",
    className: "bg-emerald-50 text-emerald-700 ring-emerald-200",
  },
  INSUFFICIENT: {
    label: "Insufficient",
    className: "bg-amber-50 text-amber-800 ring-amber-200",
  },
  NOT_AVAILABLE: {
    label: "Not Available",
    className: "bg-rose-50 text-rose-700 ring-rose-200",
  },
};

export default function StatusBadge({ status }: { status: StockStatus }) {
  const { label, className } = STYLES[status];
  return (
    <span
      className={`inline-block rounded-full px-2.5 py-0.5 text-xs font-semibold whitespace-nowrap ring-1 ring-inset ${className}`}
    >
      {label}
    </span>
  );
}
