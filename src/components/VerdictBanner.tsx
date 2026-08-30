import type { Verdict } from "@/lib/types";

export default function VerdictBanner({ verdict }: { verdict: Verdict }) {
  const tone = verdict.canProvide
    ? {
        wrapper: "border-emerald-200 bg-emerald-50",
        heading: "text-emerald-900",
        body: "text-emerald-800",
        mark: "bg-emerald-600",
      }
    : {
        wrapper: "border-rose-200 bg-rose-50",
        heading: "text-rose-900",
        body: "text-rose-800",
        mark: "bg-rose-600",
      };

  return (
    <section className={`rounded-xl border p-6 ${tone.wrapper}`}>
      <div className="flex items-start gap-3">
        <span
          aria-hidden
          className={`mt-1.5 inline-block h-2.5 w-2.5 shrink-0 rounded-full ${tone.mark}`}
        />
        <div>
          <h2 className="text-xs font-semibold tracking-wide text-slate-500 uppercase">
            Final result
          </h2>
          <p className={`mt-1 text-lg font-semibold ${tone.heading}`}>
            {verdict.summary}
          </p>

          {verdict.reasons.length > 0 && (
            <ul className={`mt-3 space-y-1 text-sm ${tone.body}`}>
              {verdict.reasons.map((reason) => (
                <li key={reason} className="flex gap-2">
                  <span aria-hidden>&bull;</span>
                  <span>{reason}</span>
                </li>
              ))}
            </ul>
          )}
        </div>
      </div>
    </section>
  );
}
