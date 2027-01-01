import React, { useState, useMemo } from 'react';
import {
  AlertOctagon,
  AlertTriangle,
  Info,
  ChevronDown,
  ChevronRight,
  CheckCircle2,
  Clock,
  ArrowUpRight,
} from 'lucide-react';

const SEVERITY_META = {
  critical: {
    label: 'Critical',
    icon: AlertOctagon,
    pill: 'bg-negative-soft text-negative border-negative-border',
    accent: 'border-l-negative',
  },
  warning: {
    label: 'Warning',
    icon: AlertTriangle,
    pill: 'bg-warning-soft text-warning border-warning-border',
    accent: 'border-l-warning',
  },
  informational: {
    label: 'Info',
    icon: Info,
    pill: 'bg-info-soft text-info border-info-border',
    accent: 'border-l-info',
  },
};

export default function AnomalyReport({ anomalyReport, onSelectFiling }) {
  const { anomalies, summary } = anomalyReport;
  const [severityFilter, setSeverityFilter] = useState('all');
  const [statusFilter, setStatusFilter] = useState('all');
  const [expandedIds, setExpandedIds] = useState(() => {
    // Expand critical unresolved anomalies by default so reviewers see them immediately
    return new Set(
      anomalies.filter((a) => a.severity === 'critical').map((a) => a.anomalyId)
    );
  });

  const filtered = useMemo(() => {
    return anomalies.filter((a) => {
      if (severityFilter !== 'all' && a.severity !== severityFilter) return false;
      if (statusFilter !== 'all' && a.status !== statusFilter) return false;
      return true;
    });
  }, [anomalies, severityFilter, statusFilter]);

  const toggleExpand = (id) => {
    setExpandedIds((prev) => {
      const next = new Set(prev);
      if (next.has(id)) next.delete(id);
      else next.add(id);
      return next;
    });
  };

  return (
    <section id="anomalies" className="mx-auto max-w-7xl px-4 pt-12 sm:px-6 lg:px-8">
      <div className="mb-5 flex flex-col gap-3 lg:flex-row lg:items-end lg:justify-between">
        <div>
          <h2 className="font-serif text-2xl font-medium tracking-tight text-ink">
            Data Quality & Anomaly Report
          </h2>
          <p className="mt-0.5 text-[13px] text-muted">
            Automated integrity checks across duplicates, revisions, dates, units, chronology, and gaps. Flags never assert fraud without evidence.
          </p>
        </div>

        {/* Summary chips */}
        <div className="flex flex-wrap gap-2 text-[12px] tabular-nums">
          <span className="rounded border border-negative-border bg-negative-soft px-2.5 py-1 font-medium text-negative">
            {summary.critical} Critical
          </span>
          <span className="rounded border border-warning-border bg-warning-soft px-2.5 py-1 font-medium text-warning">
            {summary.warning} Warning
          </span>
          <span className="rounded border border-info-border bg-info-soft px-2.5 py-1 font-medium text-info">
            {summary.informational} Info
          </span>
          <span className="rounded border border-hairline bg-surface px-2.5 py-1 font-medium text-slateink">
            {summary.unresolved} Unresolved · {summary.resolved} Resolved
          </span>
        </div>
      </div>

      {/* Filters bar */}
      <div className="mb-4 flex flex-wrap items-center justify-between gap-2 rounded border border-hairline bg-surface p-3">
        <div className="flex flex-wrap items-center gap-2">
          <div className="flex flex-wrap items-center gap-1.5">
            <span className="mr-1 text-[11.5px] font-medium text-muted">Severity:</span>
            {['all', 'critical', 'warning', 'informational'].map((sev) => (
              <button
                key={sev}
                type="button"
                onClick={() => setSeverityFilter(sev)}
                className={`rounded border px-2.5 py-1 text-[12px] font-medium capitalize transition-colors ${
                  severityFilter === sev
                    ? 'border-ink bg-ink text-white'
                    : 'border-hairline bg-paper text-slateink hover:border-ink/30'
                }`}
              >
                {sev === 'informational' ? 'Info' : sev}
              </button>
            ))}
          </div>

          <div className="hidden h-5 w-px bg-hairline sm:block" />

          <div className="flex flex-wrap items-center gap-1.5">
            <span className="mr-1 text-[11.5px] font-medium text-muted">Status:</span>
            {['all', 'unresolved', 'resolved'].map((st) => (
              <button
                key={st}
                type="button"
                onClick={() => setStatusFilter(st)}
                className={`rounded border px-2.5 py-1 text-[12px] font-medium capitalize transition-colors ${
                  statusFilter === st
                    ? 'border-ink bg-ink text-white'
                    : 'border-hairline bg-paper text-slateink hover:border-ink/30'
                }`}
              >
                {st}
              </button>
            ))}
          </div>
        </div>

        <button
          type="button"
          onClick={() => {
            const allExpanded = filtered.length > 0 && filtered.every((a) => expandedIds.has(a.anomalyId));
            setExpandedIds(allExpanded ? new Set() : new Set(filtered.map((a) => a.anomalyId)));
          }}
          className="rounded border border-hairline bg-paper px-2.5 py-1 text-[12px] font-medium text-ink transition-colors hover:border-ink/40"
        >
          {filtered.length > 0 && filtered.every((a) => expandedIds.has(a.anomalyId)) ? 'Collapse all' : 'Expand all'}
        </button>
      </div>

      {filtered.length === 0 ? (
        <div className="rounded border border-hairline bg-surface p-8 text-center text-[13px] text-muted">
          No anomalies match the selected filters.
        </div>
      ) : (
        <div className="space-y-3">
          {filtered.map((item) => {
            const meta = SEVERITY_META[item.severity] || SEVERITY_META.informational;
            const Icon = meta.icon;
            const isExpanded = expandedIds.has(item.anomalyId);

            return (
              <div
                key={item.anomalyId}
                className={`overflow-hidden rounded border border-hairline border-l-[3px] ${meta.accent} bg-surface shadow-subtle`}
              >
                <button
                  type="button"
                  onClick={() => toggleExpand(item.anomalyId)}
                  aria-expanded={isExpanded}
                  className="flex w-full items-start justify-between gap-3 p-4 text-left transition-colors hover:bg-paper/60"
                >
                  <div className="min-w-0 flex-1">
                    <div className="flex flex-wrap items-center gap-2">
                      <span className={`inline-flex items-center gap-1 rounded border px-1.5 py-0.5 text-[10.5px] font-semibold uppercase tracking-wide ${meta.pill}`}>
                        <Icon className="h-3 w-3" />
                        {meta.label}
                      </span>
                      <span className="text-[11.5px] font-medium text-muted">{item.category}</span>
                      <span className="font-mono text-[11px] text-muted/80">{item.anomalyId}</span>
                      {item.status === 'resolved' ? (
                        <span className="inline-flex items-center gap-1 rounded bg-positive-soft px-1.5 py-0.5 text-[10.5px] font-medium text-positive">
                          <CheckCircle2 className="h-3 w-3" />
                          Resolved
                        </span>
                      ) : (
                        <span className="inline-flex items-center gap-1 rounded bg-warning-soft px-1.5 py-0.5 text-[10.5px] font-medium text-warning">
                          <Clock className="h-3 w-3" />
                          Unresolved
                        </span>
                      )}
                    </div>
                    <h3 className="mt-2 text-[14.5px] font-semibold text-ink">{item.title}</h3>
                  </div>

                  <span className="mt-1 shrink-0 text-muted">
                    {isExpanded ? <ChevronDown className="h-4 w-4" /> : <ChevronRight className="h-4 w-4" />}
                  </span>
                </button>

                {isExpanded && (
                  <div className="border-t border-hairline bg-paper/50 p-4 text-[13px] leading-relaxed animate-fade-in">
                    <div className="grid grid-cols-1 gap-4 md:grid-cols-3">
                      <div>
                        <p className="text-[11px] font-semibold uppercase tracking-wider text-muted">What was detected</p>
                        <p className="mt-1 text-ink/90">{item.detected}</p>
                      </div>
                      <div>
                        <p className="text-[11px] font-semibold uppercase tracking-wider text-muted">Why it matters</p>
                        <p className="mt-1 text-slateink">{item.whyItMatters}</p>
                      </div>
                      <div>
                        <p className="text-[11px] font-semibold uppercase tracking-wider text-muted">How handled</p>
                        <p className="mt-1 text-slateink">{item.howHandled}</p>
                      </div>
                    </div>

                    {item.details?.length > 0 && (
                      <div className="mt-4 grid grid-cols-1 gap-2 rounded border border-hairline bg-surface p-3 sm:grid-cols-2 lg:grid-cols-3">
                        {item.details.map((d, idx) => (
                          <div key={idx} className="text-[12px]">
                            <p className="text-muted">{d.label}</p>
                            <p className="font-medium text-ink tabular-nums">{d.value}</p>
                          </div>
                        ))}
                      </div>
                    )}

                    {item.filingRefs?.length > 0 && (
                      <div className="mt-3 flex flex-wrap items-center gap-1.5">
                        <span className="text-[11px] text-muted">Referenced filing(s):</span>
                        {item.filingRefs.map((ref) => (
                          <button
                            key={ref}
                            type="button"
                            onClick={() => onSelectFiling(ref)}
                            className="inline-flex items-center gap-0.5 rounded border border-hairline bg-surface px-1.5 py-0.5 font-mono text-[11px] text-ink hover:border-ink/40"
                          >
                            {ref}
                            <ArrowUpRight className="h-2.5 w-2.5 text-muted" />
                          </button>
                        ))}
                      </div>
                    )}
                  </div>
                )}
              </div>
            );
          })}
        </div>
      )}
    </section>
  );
}

