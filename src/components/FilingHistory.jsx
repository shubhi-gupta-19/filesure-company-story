import React, { useState, useMemo, useEffect } from 'react';
import { Search, ChevronDown, ChevronRight, ChevronLeft, Eye } from 'lucide-react';
import { formatDisplayDate, formatINRCompact, formatRawAmount, isFiniteNumber } from '../utils/formatters.js';

const PAGE_SIZE = 15;

function buildDescription(rec) {
  if (rec.isMalformed) return rec.malformedReason || 'Malformed record';
  if (rec.category === 'Incorporation') {
    const parts = [];
    if (rec.directors?.length) parts.push(`Directors: ${rec.directors.join(', ')}`);
    if (isFiniteNumber(rec.capitalInr)) parts.push(`Capital: ${formatINRCompact(rec.capitalInr)}`);
    return parts.join(' · ') || 'Company incorporation';
  }
  if (rec.category === 'Financials') {
    const rev = rec.revenueMissing ? 'Rev N/A' : `Rev ${formatRawAmount(rec.revenueRaw, rec.unitRaw)}`;
    const prof = rec.profitMissing ? 'Profit N/A' : `Profit ${formatRawAmount(rec.profitRaw, rec.unitRaw)}`;
    return `${rev} · ${prof}${rec.revenueInr !== null ? ` (Norm: ${formatINRCompact(rec.revenueInr)})` : ''}`;
  }
  if (rec.category === 'Compliance') {
    return isFiniteNumber(rec.shareholders) ? `Shareholders: ${rec.shareholders}` : 'Annual return';
  }
  if (rec.category === 'Equity & Capital') {
    const parts = [];
    if (isFiniteNumber(rec.shares)) parts.push(`${new Intl.NumberFormat('en-IN').format(rec.shares)} shares`);
    if (isFiniteNumber(rec.raisedInr)) parts.push(`Raised ${formatINRCompact(rec.raisedInr)}`);
    return parts.join(' · ') || 'Share allotment';
  }
  if (rec.category === 'Debt & Charges') {
    const parts = [];
    if (rec.lender) parts.push(rec.lender);
    if (isFiniteNumber(rec.amountInr)) parts.push(formatINRCompact(rec.amountInr));
    return parts.join(' · ') || 'Loan filing';
  }
  if (rec.category === 'Governance') {
    return rec.directorName || 'Director update';
  }
  return rec.note || 'Registry filing';
}

function StatusBadge({ rec, anomalyFilingIds }) {
  if (rec.recordStatus === 'duplicate') {
    return (
      <span className="inline-flex rounded border border-warning-border bg-warning-soft px-1.5 py-0.5 text-[10.5px] font-medium text-warning">
        Duplicate
      </span>
    );
  }
  if (rec.recordStatus === 'superseded') {
    return (
      <span className="inline-flex rounded border border-hairline bg-paper px-1.5 py-0.5 text-[10.5px] font-medium text-muted">
        Superseded
      </span>
    );
  }
  if (rec.recordStatus === 'malformed') {
    return (
      <span className="inline-flex rounded border border-negative-border bg-negative-soft px-1.5 py-0.5 text-[10.5px] font-medium text-negative">
        Malformed
      </span>
    );
  }
  if (anomalyFilingIds.critical.has(rec.id)) {
    return (
      <span className="inline-flex rounded border border-negative-border bg-negative-soft px-1.5 py-0.5 text-[10.5px] font-medium text-negative">
        Critical Flag
      </span>
    );
  }
  if (rec.qualityFlags.includes('nonstandard_date') || rec.qualityFlags.includes('had_duplicate') || anomalyFilingIds.warning.has(rec.id)) {
    return (
      <span className="inline-flex rounded border border-warning-border bg-warning-soft px-1.5 py-0.5 text-[10.5px] font-medium text-warning">
        Check
      </span>
    );
  }
  return (
    <span className="inline-flex rounded border border-positive-border bg-positive-soft px-1.5 py-0.5 text-[10.5px] font-medium text-positive">
      Clean
    </span>
  );
}

export default function FilingHistory({ allRecords, anomalyReport, highlightedFilingId, onClearHighlight }) {
  const [search, setSearch] = useState('');
  const [category, setCategory] = useState('All');
  const [yearFilter, setYearFilter] = useState('All');
  const [showRawSuppressed, setShowRawSuppressed] = useState(true);
  const [expandedKey, setExpandedKey] = useState(null);
  const [page, setPage] = useState(1);

  // Sync external click-to-filing link
  useEffect(() => {
    if (!highlightedFilingId) return;
    setSearch(highlightedFilingId);
    setCategory('All');
    setYearFilter('All');
    setShowRawSuppressed(true);
    setPage(1);
    const match = allRecords.find((r) => r.id === highlightedFilingId);
    if (match) setExpandedKey(match.rowKey);
  }, [highlightedFilingId, allRecords]);

  const categories = useMemo(() => {
    const s = new Set(allRecords.map((r) => r.category));
    return ['All', ...Array.from(s).sort()];
  }, [allRecords]);

  const years = useMemo(() => {
    const s = new Set();
    for (const r of allRecords) {
      if (r.financialYear) s.add(`FY ${r.financialYear}`);
      else if (r.filedIso) s.add(r.filedIso.slice(0, 4));
    }
    return ['All', ...Array.from(s).sort().reverse()];
  }, [allRecords]);

  const anomalyFilingIds = useMemo(() => {
    const critical = new Set();
    const warning = new Set();
    for (const a of anomalyReport.anomalies) {
      if (a.status === 'resolved') continue;
      for (const ref of a.filingRefs || []) {
        if (a.severity === 'critical') critical.add(ref);
        else if (a.severity === 'warning') warning.add(ref);
      }
    }
    return { critical, warning };
  }, [anomalyReport]);

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    return allRecords.filter((rec) => {
      if (!showRawSuppressed && (rec.recordStatus === 'duplicate' || rec.recordStatus === 'superseded')) {
        return false;
      }
      if (category !== 'All' && rec.category !== category) return false;
      if (yearFilter !== 'All') {
        const matchFY = rec.financialYear && `FY ${rec.financialYear}` === yearFilter;
        const matchCal = rec.filedIso && rec.filedIso.slice(0, 4) === yearFilter;
        if (!matchFY && !matchCal) return false;
      }
      if (q) {
        const hay = `${rec.id} ${rec.form} ${rec.category} ${rec.financialYear || ''} ${rec.filedRaw || ''} ${rec.note || ''} ${buildDescription(rec)}`.toLowerCase();
        if (!hay.includes(q)) return false;
      }
      return true;
    });
  }, [allRecords, search, category, yearFilter, showRawSuppressed]);

  const totalPages = Math.max(1, Math.ceil(filtered.length / PAGE_SIZE));
  const safePage = Math.min(page, totalPages);
  const pageItems = filtered.slice((safePage - 1) * PAGE_SIZE, safePage * PAGE_SIZE);

  return (
    <section id="filings" className="mx-auto max-w-7xl px-4 pt-12 sm:px-6 lg:px-8">
      <div className="mb-5 flex flex-wrap items-end justify-between gap-2">
        <div>
          <h2 className="font-serif text-2xl font-medium tracking-tight text-ink">Filing History</h2>
          <p className="mt-0.5 text-[13px] text-muted">
            Full audit trail of {allRecords.length} raw records including normalized fields, duplicates, and revisions. Click any row to inspect original JSON.
          </p>
        </div>
        {highlightedFilingId && (
          <button
            type="button"
            onClick={() => {
              setSearch('');
              onClearHighlight?.();
            }}
            className="text-[12px] font-medium text-info underline underline-offset-2"
          >
            Clear filter ({highlightedFilingId})
          </button>
        )}
      </div>

      {/* Controls */}
      <div className="mb-4 grid grid-cols-1 gap-3 rounded border border-hairline bg-surface p-3 sm:grid-cols-2 lg:grid-cols-4">
        <div className="relative lg:col-span-2">
          <Search className="pointer-events-none absolute left-3 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-muted" />
          <input
            type="search"
            value={search}
            onChange={(e) => {
              setSearch(e.target.value);
              setPage(1);
            }}
            placeholder="Search ID, form, FY, director, lender..."
            aria-label="Search filing history"
            className="w-full rounded border border-hairline bg-paper py-1.5 pl-8 pr-3 text-[13px] text-ink placeholder:text-muted/70 focus:border-ink focus:bg-surface focus:outline-none"
          />
        </div>

        <select
          value={category}
          onChange={(e) => {
            setCategory(e.target.value);
            setPage(1);
          }}
          aria-label="Filter by category"
          className="rounded border border-hairline bg-paper px-2.5 py-1.5 text-[13px] text-ink focus:border-ink focus:outline-none"
        >
          {categories.map((c) => (
            <option key={c} value={c}>
              {c === 'All' ? 'All Categories' : c}
            </option>
          ))}
        </select>

        <select
          value={yearFilter}
          onChange={(e) => {
            setYearFilter(e.target.value);
            setPage(1);
          }}
          aria-label="Filter by year"
          className="rounded border border-hairline bg-paper px-2.5 py-1.5 text-[13px] text-ink focus:border-ink focus:outline-none"
        >
          {years.map((y) => (
            <option key={y} value={y}>
              {y === 'All' ? 'All Years' : y}
            </option>
          ))}
        </select>

        <div className="flex items-center justify-between gap-3 sm:col-span-2 lg:col-span-4">
          <label className="inline-flex cursor-pointer items-center gap-2 text-[12px] text-slateink">
            <input
              type="checkbox"
              checked={showRawSuppressed}
              onChange={(e) => {
                setShowRawSuppressed(e.target.checked);
                setPage(1);
              }}
              className="rounded border-hairline accent-ink"
            />
            Show duplicates & superseded revisions (raw auditability)
          </label>
          <span className="text-[12px] text-muted tabular-nums">
            Showing {filtered.length} of {allRecords.length} records
          </span>
        </div>
      </div>

      {/* Responsive Table / Mobile Card List */}
      <div className="overflow-hidden rounded border border-hairline bg-surface shadow-subtle">
        {/* Desktop table */}
        <div className="hidden overflow-x-auto md:block">
          <table className="w-full border-collapse text-left text-[13px]">
            <thead>
              <tr className="border-b border-hairline bg-paper text-[11px] font-semibold uppercase tracking-wider text-muted">
                <th className="w-8 px-3 py-2.5" />
                <th className="px-3 py-2.5">Filing ID</th>
                <th className="px-3 py-2.5">Form Type</th>
                <th className="px-3 py-2.5">Filed Date</th>
                <th className="px-3 py-2.5">FY</th>
                <th className="px-3 py-2.5">Summary</th>
                <th className="px-3 py-2.5">Category</th>
                <th className="px-3 py-2.5">Revision</th>
                <th className="px-3 py-2.5">Quality</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-hairline/80">
              {pageItems.length === 0 ? (
                <tr>
                  <td colSpan={9} className="px-4 py-8 text-center text-muted">
                    No filings match your search criteria.
                  </td>
                </tr>
              ) : (
                pageItems.map((rec) => {
                  const isOpen = expandedKey === rec.rowKey;
                  const isMutedRow = rec.recordStatus === 'duplicate' || rec.recordStatus === 'superseded';

                  return (
                    <React.Fragment key={rec.rowKey}>
                      <tr
                        onClick={() => setExpandedKey(isOpen ? null : rec.rowKey)}
                        className={`cursor-pointer transition-colors hover:bg-paper/70 ${
                          isMutedRow ? 'bg-paper/40 text-muted' : 'text-ink'
                        }`}
                      >
                        <td className="px-3 py-2.5 text-muted">
                          {isOpen ? <ChevronDown className="h-3.5 w-3.5" /> : <ChevronRight className="h-3.5 w-3.5" />}
                        </td>
                        <td className="px-3 py-2.5 font-mono text-[12px] font-medium whitespace-nowrap">{rec.id}</td>
                        <td className="px-3 py-2.5 font-medium whitespace-nowrap">{rec.form}</td>
                        <td className="px-3 py-2.5 whitespace-nowrap tabular-nums">
                          {rec.filedIso ? formatDisplayDate(rec.filedIso) : String(rec.filedRaw ?? 'Invalid')}
                          {rec.dateInfo?.isNonStandardFormat && rec.dateInfo?.isValid && (
                            <span className="ml-1 text-[10px] text-warning" title={`Raw value: "${rec.filedRaw}"`}>*</span>
                          )}
                        </td>
                        <td className="px-3 py-2.5 whitespace-nowrap tabular-nums">
                          {rec.financialYear ? `FY ${rec.financialYear}` : '—'}
                        </td>
                        <td className="max-w-[280px] truncate px-3 py-2.5 text-[12.5px] text-slateink">
                          {buildDescription(rec)}
                        </td>
                        <td className="px-3 py-2.5 whitespace-nowrap text-[12px] text-slateink">{rec.category}</td>
                        <td className="px-3 py-2.5 whitespace-nowrap text-[12px]">
                          {rec.revisionOf?.length ? (
                            <span className="text-info font-medium">Revised (replaces {rec.revisionOf.join(', ')})</span>
                          ) : rec.supersededBy ? (
                            <span className="text-muted">Replaced by {rec.supersededBy}</span>
                          ) : rec.recordStatus === 'duplicate' ? (
                            <span className="text-warning">Dup copy</span>
                          ) : (
                            <span className="text-muted">Original</span>
                          )}
                        </td>
                        <td className="px-3 py-2.5 whitespace-nowrap">
                          <StatusBadge rec={rec} anomalyFilingIds={anomalyFilingIds} />
                        </td>
                      </tr>

                      {isOpen && (
                        <tr className="bg-paper/80">
                          <td colSpan={9} className="px-6 py-4">
                            <div className="grid grid-cols-1 gap-4 lg:grid-cols-2">
                              <div>
                                <p className="mb-1.5 flex items-center gap-1.5 text-[11px] font-semibold uppercase tracking-wider text-muted">
                                  <Eye className="h-3.5 w-3.5" />
                                  Normalized Record Audit
                                </p>
                                <dl className="grid grid-cols-2 gap-x-4 gap-y-1.5 rounded border border-hairline bg-surface p-3 text-[12px]">
                                  <dt className="text-muted">Source Row</dt>
                                  <dd className="font-mono text-ink">#{rec.rowIndex + 1}</dd>
                                  <dt className="text-muted">Record Status</dt>
                                  <dd className="capitalize text-ink">{rec.recordStatus}</dd>
                                  <dt className="text-muted">Raw Date String</dt>
                                  <dd className="font-mono text-ink">{JSON.stringify(rec.filedRaw)}</dd>
                                  <dt className="text-muted">Normalized ISO</dt>
                                  <dd className="font-mono text-ink">{rec.filedIso || 'null'}</dd>
                                  {rec.category === 'Financials' && (
                                    <>
                                      <dt className="text-muted">Normalized Revenue</dt>
                                      <dd className="tabular-nums text-ink">{formatINRCompact(rec.revenueInr)}</dd>
                                      <dt className="text-muted">Normalized Profit</dt>
                                      <dd className="tabular-nums text-ink">{formatINRCompact(rec.profitInr)}</dd>
                                    </>
                                  )}
                                  <dt className="text-muted">Quality Flags</dt>
                                  <dd className="font-mono text-[11px] text-slateink">
                                    {rec.qualityFlags.length ? rec.qualityFlags.join(', ') : 'none'}
                                  </dd>
                                </dl>
                              </div>
                              <div>
                                <p className="mb-1.5 text-[11px] font-semibold uppercase tracking-wider text-muted">
                                  Original Raw JSON (Unmodified)
                                </p>
                                <pre className="max-h-[190px] overflow-auto rounded border border-hairline bg-ink/[0.03] p-3 font-mono text-[11.5px] leading-relaxed text-ink">
                                  {JSON.stringify(rec.raw, null, 2)}
                                </pre>
                              </div>
                            </div>
                          </td>
                        </tr>
                      )}
                    </React.Fragment>
                  );
                })
              )}
            </tbody>
          </table>
        </div>

        {/* Mobile stacked cards — zero horizontal overflow */}
        <div className="divide-y divide-hairline md:hidden">
          {pageItems.length === 0 ? (
            <p className="px-4 py-8 text-center text-[13px] text-muted">No filings match your search criteria.</p>
          ) : (
            pageItems.map((rec) => {
              const isOpen = expandedKey === rec.rowKey;
              return (
                <div key={rec.rowKey} className="p-4">
                  <button
                    type="button"
                    onClick={() => setExpandedKey(isOpen ? null : rec.rowKey)}
                    className="w-full text-left"
                  >
                    <div className="flex items-center justify-between gap-2">
                      <div className="flex items-center gap-2">
                        <span className="font-mono text-[12px] font-semibold text-ink">{rec.id}</span>
                        <span className="text-[12px] text-muted">{rec.category}</span>
                      </div>
                      <StatusBadge rec={rec} anomalyFilingIds={anomalyFilingIds} />
                    </div>
                    <p className="mt-1 text-[14px] font-medium text-ink">{rec.form}</p>
                    <p className="mt-0.5 text-[12px] text-muted tabular-nums">
                      {rec.filedIso ? formatDisplayDate(rec.filedIso) : String(rec.filedRaw ?? 'Invalid')}
                      {rec.financialYear ? ` · FY ${rec.financialYear}` : ''}
                    </p>
                    <p className="mt-1.5 text-[12.5px] text-slateink">{buildDescription(rec)}</p>
                  </button>
                  {isOpen && (
                    <pre className="mt-3 overflow-x-auto rounded border border-hairline bg-paper p-2.5 font-mono text-[11px] text-ink">
                      {JSON.stringify(rec.raw, null, 2)}
                    </pre>
                  )}
                </div>
              );
            })
          )}
        </div>

        {/* Pagination */}
        {totalPages > 1 && (
          <div className="flex items-center justify-between border-t border-hairline bg-paper px-4 py-2.5 text-[12px] text-slateink">
            <span className="tabular-nums">
              Page {safePage} of {totalPages}
            </span>
            <div className="flex items-center gap-1.5">
              <button
                type="button"
                disabled={safePage <= 1}
                onClick={() => setPage((p) => Math.max(1, p - 1))}
                className="inline-flex items-center gap-1 rounded border border-hairline bg-surface px-2.5 py-1 font-medium text-ink disabled:opacity-40"
              >
                <ChevronLeft className="h-3.5 w-3.5" />
                Prev
              </button>
              <button
                type="button"
                disabled={safePage >= totalPages}
                onClick={() => setPage((p) => Math.min(totalPages, p + 1))}
                className="inline-flex items-center gap-1 rounded border border-hairline bg-surface px-2.5 py-1 font-medium text-ink disabled:opacity-40"
              >
                Next
                <ChevronRight className="h-3.5 w-3.5" />
              </button>
            </div>
          </div>
        )}
      </div>
    </section>
  );
}

