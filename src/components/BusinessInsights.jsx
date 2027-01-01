import React from 'react';
import { TrendingUp, TrendingDown, AlertTriangle, Info, ArrowUpRight } from 'lucide-react';

const TONE_META = {
  positive: {
    icon: TrendingUp,
    border: 'border-l-positive',
    badge: 'bg-positive-soft text-positive border-positive-border',
  },
  negative: {
    icon: TrendingDown,
    border: 'border-l-negative',
    badge: 'bg-negative-soft text-negative border-negative-border',
  },
  warning: {
    icon: AlertTriangle,
    border: 'border-l-warning',
    badge: 'bg-warning-soft text-warning border-warning-border',
  },
  info: {
    icon: Info,
    border: 'border-l-info',
    badge: 'bg-info-soft text-info border-info-border',
  },
};

export default function BusinessInsights({ insights, onSelectFiling }) {
  if (!insights || insights.length === 0) return null;

  return (
    <section id="insights" className="mx-auto max-w-7xl px-4 pt-12 sm:px-6 lg:px-8">
      <div className="mb-5">
        <h2 className="font-serif text-2xl font-medium tracking-tight text-ink">Business Insights</h2>
        <p className="mt-0.5 text-[13px] text-muted">
          Automatically derived from normalized filing figures. Each card separates verified <strong className="font-medium text-ink">Fact</strong> from analytical <strong className="font-medium text-ink">Interpretation</strong>.
        </p>
      </div>

      <div className="grid grid-cols-1 gap-4 lg:grid-cols-2">
        {insights.map((item) => {
          const meta = TONE_META[item.tone] || TONE_META.info;
          const Icon = meta.icon;

          return (
            <article
              key={item.id}
              className={`flex flex-col justify-between rounded border border-hairline border-l-[3px] ${meta.border} bg-surface p-5 shadow-subtle`}
            >
              <div>
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <span className={`inline-flex items-center gap-1 rounded border px-2 py-0.5 text-[11px] font-medium ${meta.badge}`}>
                    <Icon className="h-3 w-3" />
                    {item.category}
                  </span>
                  <span className="text-[11.5px] font-medium text-muted tabular-nums">{item.period}</span>
                </div>

                <h3 className="mt-3 font-serif text-[18px] font-medium leading-snug text-ink">
                  {item.title}
                </h3>

                <div className="mt-3 space-y-2.5 text-[13px] leading-relaxed">
                  <div>
                    <span className="mr-1.5 inline-block rounded bg-paper px-1.5 py-0.5 text-[10px] font-semibold uppercase tracking-wider text-ink ring-1 ring-inset ring-hairline">
                      Fact
                    </span>
                    <span className="text-ink/90">{item.fact}</span>
                  </div>
                  <div>
                    <span className="mr-1.5 inline-block rounded bg-info-soft px-1.5 py-0.5 text-[10px] font-semibold uppercase tracking-wider text-info ring-1 ring-inset ring-info-border">
                      Interpretation
                    </span>
                    <span className="text-slateink">{item.interpretation}</span>
                  </div>
                  <p className="text-[12px] text-muted">
                    <strong className="font-medium text-slateink">Why it matters:</strong> {item.whyItMatters}
                  </p>
                </div>
              </div>

              <div className="mt-4 space-y-3 border-t border-hairline pt-3">
                {item.supportingFigures?.length > 0 && (
                  <div className="grid grid-cols-3 gap-2">
                    {item.supportingFigures.map((fig) => (
                      <div key={fig.label} className="rounded bg-paper px-2.5 py-1.5">
                        <p className="text-[10.5px] text-muted">{fig.label}</p>
                        <p className="text-[12.5px] font-semibold text-ink tabular-nums">{fig.value}</p>
                      </div>
                    ))}
                  </div>
                )}

                {item.filingRefs?.length > 0 && (
                  <div className="flex flex-wrap items-center gap-1.5">
                    <span className="text-[11px] text-muted">Sources:</span>
                    {item.filingRefs.map((ref) => (
                      <button
                        key={ref}
                        type="button"
                        onClick={() => onSelectFiling(ref)}
                        className="inline-flex items-center gap-0.5 rounded border border-hairline bg-paper px-1.5 py-0.5 font-mono text-[11px] text-ink transition-colors hover:border-ink/40 hover:bg-white"
                      >
                        {ref}
                        <ArrowUpRight className="h-2.5 w-2.5 text-muted" />
                      </button>
                    ))}
                  </div>
                )}
              </div>
            </article>
          );
        })}
      </div>
    </section>
  );
}

