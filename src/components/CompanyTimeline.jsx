import React, { useState, useMemo } from 'react';
import { ArrowUpRight } from 'lucide-react';

const CATEGORIES = ['All', 'Incorporation', 'Financials', 'Revisions', 'Capital & Debt', 'Governance', 'Compliance'];

const DOT_STYLES = {
  positive: 'bg-positive ring-positive/20',
  negative: 'bg-negative ring-negative/20',
  warning: 'bg-warning ring-warning/20',
  info: 'bg-info ring-info/20',
  neutral: 'bg-muted ring-muted/20',
};

const BADGE_STYLES = {
  positive: 'bg-positive-soft text-positive border-positive-border',
  negative: 'bg-negative-soft text-negative border-negative-border',
  warning: 'bg-warning-soft text-warning border-warning-border',
  info: 'bg-info-soft text-info border-info-border',
  neutral: 'bg-paper text-slateink border-hairline',
};

export default function CompanyTimeline({ timeline, onSelectFiling }) {
  const [selectedCategory, setSelectedCategory] = useState('All');
  const [showAll, setShowAll] = useState(false);

  const filtered = useMemo(() => {
    if (selectedCategory === 'All') return timeline;
    return timeline.filter((ev) => ev.category === selectedCategory);
  }, [timeline, selectedCategory]);

  const MAX_INITIAL = 25;
  const visibleEvents = showAll ? filtered : filtered.slice(0, MAX_INITIAL);
  const hasMore = filtered.length > MAX_INITIAL && !showAll;

  if (!timeline || timeline.length === 0) return null;

  return (
    <section id="timeline" className="mx-auto max-w-7xl px-4 pt-12 sm:px-6 lg:px-8">
      <div className="mb-5 flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <h2 className="font-serif text-2xl font-medium tracking-tight text-ink">Business Story Timeline</h2>
          <p className="mt-0.5 text-[13px] text-muted">
            Chronological history generated dynamically from {timeline.length} events and gap markers
          </p>
        </div>

        <div className="flex gap-1.5 overflow-x-auto pb-1">
          {CATEGORIES.map((cat) => {
            const active = selectedCategory === cat;
            return (
              <button
                key={cat}
                type="button"
                onClick={() => {
                  setSelectedCategory(cat);
                  setShowAll(false);
                }}
                className={`shrink-0 rounded border px-2.5 py-1 text-[12px] font-medium transition-colors ${
                  active
                    ? 'border-ink bg-ink text-white'
                    : 'border-hairline bg-surface text-slateink hover:border-ink/30 hover:text-ink'
                }`}
              >
                {cat}
              </button>
            );
          })}
        </div>
      </div>

      <div className="rounded border border-hairline bg-surface p-5 shadow-subtle sm:p-6">
        {visibleEvents.length === 0 ? (
          <p className="py-6 text-center text-[13px] text-muted">No timeline events in this category.</p>
        ) : (
          <ol className="relative space-y-0 border-l border-hairline pl-6 sm:ml-28 sm:pl-7">
            {visibleEvents.map((ev) => {
              const dotClass = DOT_STYLES[ev.tone] || DOT_STYLES.neutral;
              const badgeClass = BADGE_STYLES[ev.tone] || BADGE_STYLES.neutral;

              return (
                <li key={ev.id} className="relative pb-6 last:pb-0">
                  {/* Date rail on desktop */}
                  <span className="hidden text-right text-[12px] font-medium text-muted tabular-nums sm:absolute sm:-left-[138px] sm:top-0.5 sm:block sm:w-[104px]">
                    {ev.dateLabel}
                  </span>

                  {/* Timeline dot */}
                  <span
                    className={`absolute -left-[29px] top-1.5 h-2.5 w-2.5 rounded-full ring-4 ${dotClass} sm:-left-[33px]`}
                    aria-hidden="true"
                  />

                  <div
                    className={`rounded border p-3.5 transition-colors ${
                      ev.isGapMarker
                        ? 'border-dashed border-warning-border bg-warning-soft/50'
                        : 'border-hairline bg-paper/50 hover:bg-paper'
                    }`}
                  >
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <div className="flex flex-wrap items-center gap-2">
                        <span className="text-[11.5px] font-medium text-muted tabular-nums sm:hidden">
                          {ev.dateLabel}
                        </span>
                        <h3 className="text-[14.5px] font-semibold text-ink">{ev.title}</h3>
                        {ev.badge && (
                          <span className={`rounded border px-1.5 py-0.5 text-[10.5px] font-semibold ${badgeClass}`}>
                            {ev.badge}
                          </span>
                        )}
                      </div>

                      <div className="flex items-center gap-2">
                        <span className="text-[11px] font-medium text-muted">{ev.category}</span>
                        {ev.filingId && (
                          <button
                            type="button"
                            onClick={() => onSelectFiling(ev.filingId)}
                            className="inline-flex items-center gap-0.5 rounded border border-hairline bg-surface px-1.5 py-0.5 font-mono text-[11px] text-ink hover:border-ink/40"
                          >
                            {ev.filingId}
                            <ArrowUpRight className="h-2.5 w-2.5 text-muted" />
                          </button>
                        )}
                      </div>
                    </div>
                    <p className="mt-1.5 text-[13px] leading-relaxed text-slateink">{ev.description}</p>
                  </div>
                </li>
              );
            })}
          </ol>
        )}

        {hasMore && (
          <div className="mt-5 border-t border-hairline pt-4 text-center">
            <button
              type="button"
              onClick={() => setShowAll(true)}
              className="rounded border border-hairline bg-paper px-4 py-1.5 text-[12.5px] font-medium text-ink hover:border-ink/40"
            >
              Show all {filtered.length} events
            </button>
          </div>
        )}
      </div>
    </section>
  );
}

