import type { AnalysisReport as Report, Confidence } from "@/lib/types";

const CONFIDENCE_STYLES: Record<Confidence, string> = {
  high: "bg-emerald-50 text-emerald-700 ring-emerald-200",
  medium: "bg-amber-50 text-amber-800 ring-amber-200",
  low: "bg-rose-50 text-rose-700 ring-rose-200",
};

export default function AnalysisReport({ report }: { report: Report }) {
  return (
    <section className="rounded-xl border border-slate-200 bg-white p-6">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div>
          <h2 className="text-xs font-semibold tracking-wide text-slate-500 uppercase">
            AI analysis report
          </h2>
          <p className="mt-1 text-xl font-semibold text-slate-900">
            {report.productName}
          </p>
          <p className="text-sm text-slate-500">{report.productType}</p>
        </div>
        <span
          className={`rounded-full px-3 py-1 text-xs font-semibold whitespace-nowrap ring-1 ring-inset ${CONFIDENCE_STYLES[report.confidence]}`}
        >
          {report.confidence} confidence
        </span>
      </div>

      <p className="mt-4 text-sm leading-relaxed text-slate-700">
        {report.description}
      </p>

      {report.identifiedComponents.length > 0 && (
        <div className="mt-5">
          <h3 className="text-xs font-semibold tracking-wide text-slate-500 uppercase">
            Identified items
          </h3>
          <ul className="mt-2 flex flex-wrap gap-2">
            {report.identifiedComponents.map((component) => (
              <li
                key={component}
                className="rounded-full bg-slate-100 px-3 py-1 text-sm text-slate-700"
              >
                {component}
              </li>
            ))}
          </ul>
        </div>
      )}

      {report.confidenceNotes && (
        <p className="mt-5 border-t border-slate-100 pt-4 text-sm text-slate-500 italic">
          <span className="font-medium not-italic text-slate-600">Note: </span>
          {report.confidenceNotes}
        </p>
      )}
    </section>
  );
}
