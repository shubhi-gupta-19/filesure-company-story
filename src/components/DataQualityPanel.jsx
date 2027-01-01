import React from 'react';
import { ShieldCheck, Scale, AlertCircle, CalendarX2, FileCheck2 } from 'lucide-react';
import { formatINR, formatRawAmount } from '../utils/formatters.js';

export default function DataQualityPanel({ cleaned, metrics, anomalyReport, sensitivityActive = false }) {
  const { stats, cleaningLog, companyMeta } = cleaned;
  const unresolvedAnomalies = anomalyReport.anomalies.filter((a) => a.status === 'unresolved');

  const rules = [
    {
      icon: FileCheck2,
      title: 'Duplicate Record Detection',
      body: `Records sharing a filing ID are normalized (including date format standardization) and compared semantically. Exact duplicates (${stats.duplicateCount} removed) keep the ISO-dated canonical row while preserving the duplicate copy for audit. Conflicting records with the same ID are never auto-merged.`,
    },
    {
      icon: Scale,
      title: 'Revised Financial Statements',
      body: `Multiple Accounts filings for the same financial year are compared by explicit revision markers (e.g., "Revised") and filing chronology. ${cleaningLog.revisionResolutions.length} revision(s) were resolved cleanly so superseded statements are never double-counted as separate financial years.`,
    },
    {
      icon: ShieldCheck,
      title: 'Financial Unit Normalization',
      body: `All Accounts figures are converted strictly from their declared unit into base INR (rupees ×1, thousands ×10³, lakhs ×10⁵, crores ×10⁷). Original values and units remain intact. Suspected unit-label errors are flagged — never silently rewritten.`,
    },
    {
      icon: CalendarX2,
      title: 'Missing Financial Years & Null Safety',
      body: `Missing years (${metrics.missingAccountFYs.length ? metrics.missingAccountFYs.join(', ') : 'none'}) and null financial values are never coerced to ₹0. Charts insert explicit gaps with broken lines, and growth after a missing year is labeled as a multi-year change with CAGR rather than 1-year YoY.`,
    },
  ];

  return (
    <section id="transparency" className="mx-auto max-w-7xl px-4 pb-16 pt-12 sm:px-6 lg:px-8">
      <div className="mb-5">
        <h2 className="font-serif text-2xl font-medium tracking-tight text-ink">
          Data Processing Transparency
        </h2>
        <p className="mt-0.5 text-[13px] text-muted">
          Exact rules, unit conversions, assumptions, and open items governing every number on this page. Source JSON is never modified destructively.
        </p>
      </div>

      {/* Methodology cards */}
      <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
        {rules.map((r) => {
          const Icon = r.icon;
          return (
            <div key={r.title} className="rounded border border-hairline bg-surface p-5 shadow-subtle">
              <div className="flex items-center gap-2 text-ink">
                <Icon className="h-4 w-4 text-info" />
                <h3 className="text-[14.5px] font-semibold">{r.title}</h3>
              </div>
              <p className="mt-2 text-[13px] leading-relaxed text-slateink">{r.body}</p>
            </div>
          );
        })}
      </div>

      {/* Unit Conversion Audit Table */}
      {cleaningLog.unitAudit.length > 0 && (
        <div className="mt-5 overflow-hidden rounded border border-hairline bg-surface shadow-subtle">
          <div className="flex flex-wrap items-center justify-between gap-2 border-b border-hairline bg-paper px-4 py-3">
            <h3 className="text-[12px] font-semibold uppercase tracking-wider text-muted">
              Accounts Unit Normalization Audit Table (As Filed)
            </h3>
            {sensitivityActive && (
              <span className="rounded border border-warning-border bg-warning-soft px-2 py-0.5 text-[11px] font-medium text-warning">
                Note: Table preserves declared units; KPIs/charts show hypothetical sensitivity preview
              </span>
            )}
          </div>
          <div className="overflow-x-auto">
            <table className="w-full border-collapse text-left text-[12.5px]">
              <thead>
                <tr className="border-b border-hairline text-[11px] font-semibold uppercase tracking-wider text-muted">
                  <th className="px-4 py-2.5">FY</th>
                  <th className="px-4 py-2.5">Filing ID</th>
                  <th className="px-4 py-2.5">Declared Unit</th>
                  <th className="px-4 py-2.5">Raw Revenue</th>
                  <th className="px-4 py-2.5">Normalized Revenue (INR)</th>
                  <th className="px-4 py-2.5">Raw Profit</th>
                  <th className="px-4 py-2.5">Normalized Profit (INR)</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-hairline/70 tabular-nums">
                {cleaningLog.unitAudit.map((row) => {
                  const isOverriddenRow = sensitivityActive && metrics.activeOverrides?.[row.id];
                  return (
                    <tr key={row.id} className={isOverriddenRow ? 'bg-warning-soft/50' : 'hover:bg-paper/50'}>
                      <td className="px-4 py-2 font-medium text-ink">FY {row.financialYear}</td>
                      <td className="px-4 py-2 font-mono text-[11.5px] text-slateink">{row.id}</td>
                      <td className="px-4 py-2 capitalize text-slateink">
                        {row.originalUnit || 'missing'}
                        {isOverriddenRow && (
                          <span className="ml-1.5 rounded bg-warning-soft px-1 py-0.5 text-[10px] font-semibold text-warning ring-1 ring-inset ring-warning-border">
                            preview: {metrics.activeOverrides[row.id]}
                          </span>
                        )}
                      </td>
                      <td className="px-4 py-2 text-slateink">{formatRawAmount(row.rawRevenue, row.originalUnit)}</td>
                      <td className="px-4 py-2 font-medium text-ink">{formatINR(row.revenueInr)}</td>
                      <td className="px-4 py-2 text-slateink">{formatRawAmount(row.rawProfit, row.originalUnit)}</td>
                      <td className={`px-4 py-2 font-medium ${row.profitInr < 0 ? 'text-negative' : 'text-ink'}`}>
                        {formatINR(row.profitInr)}
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* Assumptions & Unresolved */}
      <div className="mt-5 grid grid-cols-1 gap-4 lg:grid-cols-2">
        <div className="rounded border border-hairline bg-surface p-5">
          <h3 className="text-[13px] font-semibold text-ink">Key Analytical Assumptions</h3>
          <ul className="mt-2.5 space-y-1.5 text-[12.5px] leading-relaxed text-slateink">
            <li>• Indian Financial Year runs 1 April – 31 March (e.g. FY 2024-25 ends 31 Mar 2025).</li>
            <li>• Revenue growth = (Current − Previous) ÷ Previous × 100; undefined for zero/negative bases.</li>
            <li>• Net profit margin = Net Profit ÷ Revenue × 100; scale-invariant across INR unit conversions.</li>
            <li>• Balance sheet figures (assets, debt, net worth) are omitted when absent rather than estimated.</li>
            <li>• Active directors are reconstructed strictly from Incorporation and Director join/leave filings.</li>
          </ul>
        </div>

        <div className="rounded border border-warning-border bg-warning-soft/50 p-5">
          <div className="flex items-center gap-2 text-warning">
            <AlertCircle className="h-4 w-4" />
            <h3 className="text-[13px] font-semibold">Unresolved Items Requiring Source Verification</h3>
          </div>
          {unresolvedAnomalies.length === 0 ? (
            <p className="mt-2 text-[12.5px] text-slateink">No unresolved anomalies remain in this dataset.</p>
          ) : (
            <ul className="mt-2.5 space-y-1.5 text-[12.5px] leading-relaxed text-ink/90">
              {unresolvedAnomalies.map((a) => (
                <li key={a.anomalyId}>
                  <span className="font-mono text-[11px] font-semibold text-warning">{a.anomalyId}</span> — {a.title}
                </li>
              ))}
            </ul>
          )}
        </div>
      </div>

      {/* Footer note */}
      <footer className="mt-10 border-t border-hairline pt-6 text-center text-[12px] text-muted">
        <p>
          FileSure — Company Story Intelligence · Client-side analytical demonstration.
          {companyMeta.note ? ` Data notice: "${companyMeta.note}"` : ''}
        </p>
      </footer>
    </section>
  );
}

