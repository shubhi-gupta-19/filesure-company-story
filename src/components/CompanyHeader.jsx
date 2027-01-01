import React from 'react';
import { Calendar, FileText, AlertTriangle, CheckCircle2, Info, SlidersHorizontal, RotateCcw } from 'lucide-react';
import { formatDisplayDate, formatINRCompact, pluralize } from '../utils/formatters.js';

const TONE_STYLES = {
  positive: 'bg-positive-soft text-positive border-positive-border',
  warning: 'bg-warning-soft text-warning border-warning-border',
  negative: 'bg-negative-soft text-negative border-negative-border',
  neutral: 'bg-black/[0.04] text-slateink border-hairline',
};

export default function CompanyHeader({
  cleaned,
  metrics,
  executiveBrief,
  anomalySummary,
  sensitivityActive,
  onToggleSensitivity,
  customDatasetLabel,
  onResetDataset,
}) {
  const { companyMeta, stats } = cleaned;
  const { reportingPeriod, suspectedUnitMismatches, governance } = metrics;
  const { healthBadge, headline, bullets } = executiveBrief;

  const badgeTone = TONE_STYLES[healthBadge.tone] || TONE_STYLES.neutral;
  const primaryMismatch = suspectedUnitMismatches[0] || null;

  return (
    <section id="top" className="border-b border-hairline bg-surface">
      <div className="mx-auto max-w-7xl px-4 py-8 sm:px-6 sm:py-10 lg:px-8">
        {/* Synthetic / Custom dataset notice */}
        {(companyMeta.isSyntheticNote || customDatasetLabel) && (
          <div className="mb-5 flex flex-wrap items-center justify-between gap-2 rounded border border-info-border bg-info-soft px-3.5 py-2 text-[12px] text-info">
            <div className="flex items-center gap-2">
              <Info className="h-3.5 w-3.5 shrink-0" />
              <span>
                {customDatasetLabel ? (
                  <>
                    Viewing custom dataset: <strong className="font-semibold">{customDatasetLabel}</strong>.{' '}
                  </>
                ) : null}
                {companyMeta.note ? companyMeta.note : null}
              </span>
            </div>
            {customDatasetLabel && (
              <button
                type="button"
                onClick={onResetDataset}
                className="inline-flex items-center gap-1 font-medium underline underline-offset-2 hover:text-ink"
              >
                <RotateCcw className="h-3 w-3" />
                Reset to default filings.json
              </button>
            )}
          </div>
        )}

        {/* Top Row: Name + Health Status */}
        <div className="flex flex-col gap-4 lg:flex-row lg:items-start lg:justify-between">
          <div className="max-w-3xl">
            <p className="mb-1.5 text-[11px] font-semibold uppercase tracking-[0.12em] text-muted">
              Corporate Filings Briefing
            </p>
            <h1 className="font-serif text-3xl font-medium tracking-tight text-ink sm:text-[40px] sm:leading-[1.12]">
              {companyMeta.name || 'Unnamed Company'}
            </h1>
            {!companyMeta.name && (
              <p className="mt-1 text-xs text-muted">Company name was not provided in the source JSON.</p>
            )}

            {/* Metadata strip — strictly factual values from JSON only */}
            <div className="mt-4 flex flex-wrap items-center gap-x-5 gap-y-2 text-[13px] text-slateink">
              {companyMeta.cin && (
                <span className="font-mono text-[12px] text-ink">CIN: {companyMeta.cin}</span>
              )}
              {companyMeta.incorporationDate && (
                <span className="inline-flex items-center gap-1.5">
                  <Calendar className="h-3.5 w-3.5 text-muted" />
                  Incorporated {formatDisplayDate(companyMeta.incorporationDate)}
                </span>
              )}
              {companyMeta.status && (
                <span>Status: <strong className="font-medium text-ink">{companyMeta.status}</strong></span>
              )}
              {companyMeta.industry && (
                <span>Activity: <strong className="font-medium text-ink">{companyMeta.industry}</strong></span>
              )}
              <span className="inline-flex items-center gap-1.5 tabular-nums">
                <FileText className="h-3.5 w-3.5 text-muted" />
                {stats.canonicalCount} canonical filings
                {stats.rawCount !== stats.canonicalCount && (
                  <span className="text-muted">({stats.rawCount} raw)</span>
                )}
              </span>
              <span className="tabular-nums">Period: <strong className="font-medium text-ink">{reportingPeriod}</strong></span>
              {governance.currentDirectors.length > 0 && (
                <span>
                  Board: <strong className="font-medium text-ink">{governance.currentDirectors.join(', ')}</strong>
                </span>
              )}
            </div>
          </div>

          <div className="flex shrink-0 flex-col items-start gap-2.5 lg:items-end">
            <span
              className={`inline-flex items-center gap-1.5 rounded-full border px-3 py-1 text-[12px] font-medium ${badgeTone}`}
            >
              {healthBadge.tone === 'positive' ? (
                <CheckCircle2 className="h-3.5 w-3.5" />
              ) : (
                <AlertTriangle className="h-3.5 w-3.5" />
              )}
              {healthBadge.label}
            </span>
            <p className="text-[12px] text-muted tabular-nums">
              {pluralize(anomalySummary.unresolved, 'unresolved flag')} · {anomalySummary.resolved} auto-handled
            </p>
          </div>
        </div>

        {/* One-Minute Executive Brief */}
        <div className="mt-7 rounded border border-hairline bg-paper p-5">
          <div className="mb-2 flex items-center justify-between gap-4">
            <h2 className="text-[11px] font-semibold uppercase tracking-[0.1em] text-muted">
              One-Minute Executive Summary
            </h2>
            {companyMeta.initialCapitalInr !== null && (
              <span className="text-[12px] text-muted tabular-nums">
                Initial capital: {formatINRCompact(companyMeta.initialCapitalInr)}
              </span>
            )}
          </div>
          <p className="font-serif text-[18px] leading-snug text-ink sm:text-[19px]">
            {headline}
          </p>
          {bullets.length > 0 && (
            <ul className="mt-3 space-y-1.5 border-t border-hairline pt-3 text-[13.5px] leading-relaxed text-slateink">
              {bullets.map((b, idx) => (
                <li key={idx} className="flex items-start gap-2.5">
                  <span className="mt-2 h-1 w-1 shrink-0 rounded-full bg-ink/40" aria-hidden="true" />
                  <span>{b}</span>
                </li>
              ))}
            </ul>
          )}
        </div>

        {/* Interactive Sensitivity Toggle when a suspected unit mismatch exists */}
        {primaryMismatch && (
          <div
            className={`mt-4 flex flex-col gap-3 rounded border px-4 py-3 sm:flex-row sm:items-center sm:justify-between ${
              sensitivityActive
                ? 'border-warning-border bg-warning-soft'
                : 'border-hairline bg-surface'
            }`}
          >
            <div className="flex items-start gap-2.5 text-[12.5px] leading-relaxed">
              <SlidersHorizontal className={`mt-0.5 h-4 w-4 shrink-0 ${sensitivityActive ? 'text-warning' : 'text-muted'}`} />
              <div>
                <p className="font-semibold text-ink">
                  {sensitivityActive
                    ? `Sensitivity View Active — Treating ${primaryMismatch.filingId} (FY ${primaryMismatch.financialYear}) as ${primaryMismatch.suspectedUnitLabel}`
                    : `Suspected ${primaryMismatch.factor}× unit label error detected in ${primaryMismatch.filingId} (FY ${primaryMismatch.financialYear})`}
                </p>
                <p className="text-slateink">
                  {sensitivityActive
                    ? `Hypothetical unverified view only. Source filing declares "${primaryMismatch.declaredUnit}" (${formatINRCompact(primaryMismatch.declaredRevenueInr)}). Original filings.json is never modified.`
                    : `Default view strictly uses declared unit "${primaryMismatch.declaredUnit}" (${formatINRCompact(primaryMismatch.declaredRevenueInr)}). Toggle to preview how metrics & charts look if the unit were "${primaryMismatch.suspectedUnit}".`}
                </p>
              </div>
            </div>
            <button
              type="button"
              onClick={onToggleSensitivity}
              className={`shrink-0 rounded border px-3 py-1.5 text-[12px] font-medium transition-colors ${
                sensitivityActive
                  ? 'border-warning bg-warning text-white hover:bg-warning/90'
                  : 'border-hairline bg-paper text-ink hover:border-ink/40'
              }`}
              aria-pressed={sensitivityActive}
            >
              {sensitivityActive ? 'Revert to As-Filed Units' : `Preview as ${primaryMismatch.suspectedUnit}`}
            </button>
          </div>
        )}
      </div>
    </section>
  );
}

