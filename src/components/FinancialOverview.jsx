import React from 'react';
import { TrendingUp, TrendingDown, Minus, AlertTriangle } from 'lucide-react';
import { formatINR, formatINRCompact, formatPercent, isFiniteNumber } from '../utils/formatters.js';

function KpiCard({ label, value, subtext, badge, badgeTone = 'neutral', footer, warning }) {
  const toneMap = {
    positive: 'bg-positive-soft text-positive border-positive-border',
    negative: 'bg-negative-soft text-negative border-negative-border',
    warning: 'bg-warning-soft text-warning border-warning-border',
    neutral: 'bg-black/[0.04] text-slateink border-hairline',
  };

  return (
    <div className="flex flex-col justify-between rounded border border-hairline bg-surface p-5 shadow-subtle">
      <div>
        <div className="flex items-start justify-between gap-2">
          <p className="text-[12px] font-medium text-muted">{label}</p>
          {warning && (
            <span
              className="inline-flex items-center gap-1 rounded border border-warning-border bg-warning-soft px-1.5 py-0.5 text-[10px] font-semibold uppercase tracking-wide text-warning"
              title={warning}
            >
              <AlertTriangle className="h-3 w-3" />
              Check
            </span>
          )}
        </div>
        <p className="mt-2.5 text-[28px] font-semibold tracking-tight text-ink tabular-nums sm:text-[30px]">
          {value}
        </p>
        {subtext && <p className="mt-1 text-[12px] text-muted tabular-nums">{subtext}</p>}
      </div>

      <div className="mt-4 space-y-2 border-t border-hairline/80 pt-3">
        {badge && (
          <span
            className={`inline-flex items-center gap-1 rounded border px-2 py-0.5 text-[11.5px] font-medium tabular-nums ${toneMap[badgeTone]}`}
          >
            {badgeTone === 'positive' && <TrendingUp className="h-3 w-3" />}
            {badgeTone === 'negative' && <TrendingDown className="h-3 w-3" />}
            {badgeTone === 'neutral' && <Minus className="h-3 w-3" />}
            {badge}
          </span>
        )}
        {footer && <p className="text-[11.5px] leading-snug text-muted">{footer}</p>}
      </div>
    </div>
  );
}

export default function FinancialOverview({ metrics, sensitivityActive }) {
  const { kpis, capital, governance } = metrics;
  const {
    latest,
    previous,
    previousIsSuspectedMismatch,
    cleanAnchor,
    cleanAnchorGap,
    cleanAnchorCAGR,
    cleanAnchorGrowth,
    latestBalanceSheet,
    lifetimeCAGR,
    lifetimeSpan,
    earliest,
  } = kpis;

  if (!latest) {
    return (
      <section id="overview" className="mx-auto max-w-7xl px-4 py-8 sm:px-6 lg:px-8">
        <div className="rounded border border-hairline bg-surface p-6 text-sm text-slateink">
          No financial Accounts filings are present to compute revenue, profit, or margin metrics.
        </div>
      </section>
    );
  }

  // Revenue Growth card logic (transparently handles unit anomalies and missing years!)
  let growthValue = 'N/A';
  let growthSub = latest.revenueGrowthReason || 'No prior year available';
  let growthBadge = null;
  let growthTone = 'neutral';
  let growthWarning = null;
  let growthFooter = '';

  if (previousIsSuspectedMismatch && !sensitivityActive && cleanAnchor) {
    // Show clean 2-year CAGR prominently rather than a misleading +12,522% spike!
    growthValue = cleanAnchorGrowth?.value !== null ? formatPercent(cleanAnchorGrowth.value, { showSign: true }) : 'N/A';
    growthSub = `${cleanAnchorGap}-yr change vs FY ${cleanAnchor.fy} (${formatINRCompact(cleanAnchor.revenueInr)})`;
    growthBadge = cleanAnchorCAGR !== null ? `${formatPercent(cleanAnchorCAGR, { showSign: true })} CAGR` : null;
    growthTone = cleanAnchorGrowth?.value >= 0 ? 'positive' : 'negative';
    growthWarning = `Prior FY ${previous.fy} flagged as suspected unit mismatch`;
    growthFooter = `Direct YoY vs declared FY ${previous.fy} (${formatPercent(latest.revenueGrowthPct, { showSign: true })}) is distorted by suspected unit error in ${previous.filingId}.`;
  } else if (isFiniteNumber(latest.revenueGrowthPct)) {
    growthValue = formatPercent(latest.revenueGrowthPct, { showSign: true });
    growthSub = latest.isDirectYoY
      ? `vs FY ${previous.fy} (${formatINRCompact(previous.revenueInr)})`
      : `${latest.gapYears}-yr change vs FY ${latest.comparisonFY}`;
    growthBadge = latest.isDirectYoY
      ? `${formatINRCompact(latest.revenueAbsDeltaInr, { showSign: true })}`
      : latest.cagrPct !== null
        ? `${formatPercent(latest.cagrPct, { showSign: true })} CAGR`
        : 'Multi-year gap';
    growthTone = latest.revenueGrowthPct >= 0 ? 'positive' : 'negative';
    growthFooter = sensitivityActive
      ? `Calculated using unverified hypothetical unit for ${metrics.suspectedUnitMismatches[0]?.filingId}.`
      : `Formula: (Current − Previous) ÷ Previous × 100`;
  } else if (previous) {
    growthFooter = latest.revenueGrowthReason || 'Cannot divide by zero or negative base.';
  }

  // Profit margin logic
  const marginVal = isFiniteNumber(latest.marginPct) ? formatPercent(latest.marginPct) : 'N/A';
  const prevMarginCompare =
    previousIsSuspectedMismatch && cleanAnchor
      ? cleanAnchor
      : previous;
  const marginDiffPP =
    isFiniteNumber(latest.marginPct) && prevMarginCompare && isFiniteNumber(prevMarginCompare.marginPct)
      ? latest.marginPct - prevMarginCompare.marginPct
      : null;

  // Capital / Balance Sheet KPI
  const hasBalanceSheet = Boolean(latestBalanceSheet);

  return (
    <section id="overview" className="mx-auto max-w-7xl px-4 pt-8 sm:px-6 lg:px-8">
      <div className="mb-4 flex flex-wrap items-end justify-between gap-2">
        <div>
          <h2 className="font-serif text-2xl font-medium tracking-tight text-ink">Financial Snapshot</h2>
          <p className="mt-0.5 text-[13px] text-muted">
            Latest reported year: <span className="font-medium text-ink">FY {latest.fy}</span> (normalized to base INR)
            {sensitivityActive && (
              <span className="ml-2 rounded border border-warning-border bg-warning-soft px-1.5 py-0.5 text-[11px] font-medium text-warning">
                Hypothetical sensitivity active
              </span>
            )}
          </p>
        </div>
        {lifetimeCAGR !== null && earliest && (
          <p className="text-[12px] text-muted tabular-nums">
            {lifetimeSpan}-year revenue CAGR (FY {earliest.fy}–{latest.fy}):{' '}
            <strong className="font-semibold text-ink">{formatPercent(lifetimeCAGR, { showSign: true })}</strong>
          </p>
        )}
      </div>

      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <KpiCard
          label={`Revenue · FY ${latest.fy}`}
          value={formatINRCompact(latest.revenueInr)}
          subtext={isFiniteNumber(latest.revenueInr) ? `Exact: ${formatINR(latest.revenueInr)}` : 'Missing value'}
          badge={latest.declaredUnit ? `Filed in ${latest.declaredUnit}` : null}
          badgeTone="neutral"
          footer={`Source filing: ${latest.filingId || 'N/A'}${latest.isRevised ? ' (Revised)' : ''}`}
        />

        <KpiCard
          label={`Net ${latest.profitInr < 0 ? 'Loss' : 'Profit'} · FY ${latest.fy}`}
          value={formatINRCompact(latest.profitInr)}
          subtext={isFiniteNumber(latest.profitInr) ? `Exact: ${formatINR(latest.profitInr)}` : 'Missing value'}
          badge={
            isFiniteNumber(latest.profitInr)
              ? latest.profitInr < 0
                ? 'Loss reported'
                : 'Profitable'
              : 'Unavailable'
          }
          badgeTone={
            isFiniteNumber(latest.profitInr)
              ? latest.profitInr < 0
                ? 'negative'
                : 'positive'
              : 'neutral'
          }
          footer={
            prevMarginCompare && isFiniteNumber(latest.profitInr) && isFiniteNumber(prevMarginCompare.profitInr)
              ? `${formatINRCompact(latest.profitInr - prevMarginCompare.profitInr, { showSign: true })} vs FY ${prevMarginCompare.fy}`
              : 'Normalized to base INR'
          }
        />

        <KpiCard
          label={
            previousIsSuspectedMismatch && !sensitivityActive && cleanAnchor
              ? `Revenue Growth (${cleanAnchorGap}-yr)`
              : 'Revenue Growth (YoY)'
          }
          value={growthValue}
          subtext={growthSub}
          badge={growthBadge}
          badgeTone={growthTone}
          warning={growthWarning}
          footer={growthFooter}
        />

        <KpiCard
          label={`Net Profit Margin · FY ${latest.fy}`}
          value={marginVal}
          subtext={
            isFiniteNumber(latest.marginPct)
              ? `Profit ÷ Revenue × 100`
              : latest.marginReason || 'Unavailable'
          }
          badge={
            marginDiffPP !== null
              ? `${marginDiffPP >= 0 ? '+' : ''}${marginDiffPP.toFixed(1)} pp vs FY ${prevMarginCompare.fy}`
              : null
          }
          badgeTone={marginDiffPP === null ? 'neutral' : marginDiffPP >= 0 ? 'positive' : 'negative'}
          footer={
            metrics.kpis.lossYears.length > 0
              ? `${metrics.kpis.lossYears.length} loss year(s) recorded across ${metrics.reportedYears.length} filings`
              : 'Profitable in every reported year'
          }
        />
      </div>

      {/* Balance sheet row if present, otherwise factual Capital & Ownership summary strip */}
      <div className="mt-4 grid grid-cols-2 gap-3 rounded border border-hairline bg-surface p-4 sm:grid-cols-4 sm:gap-4">
        {hasBalanceSheet ? (
          <>
            <div>
              <p className="text-[11px] font-medium uppercase tracking-wider text-muted">Total Assets</p>
              <p className="mt-1 text-[16px] font-semibold text-ink tabular-nums">
                {formatINRCompact(latestBalanceSheet.totalAssetsInr)}
              </p>
              <p className="text-[11px] text-muted">FY {latestBalanceSheet.fy}</p>
            </div>
            <div>
              <p className="text-[11px] font-medium uppercase tracking-wider text-muted">Total Liabilities</p>
              <p className="mt-1 text-[16px] font-semibold text-ink tabular-nums">
                {formatINRCompact(latestBalanceSheet.totalLiabilitiesInr)}
              </p>
              <p className="text-[11px] text-muted">FY {latestBalanceSheet.fy}</p>
            </div>
            <div>
              <p className="text-[11px] font-medium uppercase tracking-wider text-muted">Total Debt</p>
              <p className="mt-1 text-[16px] font-semibold text-ink tabular-nums">
                {formatINRCompact(latestBalanceSheet.totalDebtInr)}
              </p>
              <p className="text-[11px] text-muted">FY {latestBalanceSheet.fy}</p>
            </div>
            <div>
              <p className="text-[11px] font-medium uppercase tracking-wider text-muted">Net Worth</p>
              <p className="mt-1 text-[16px] font-semibold text-ink tabular-nums">
                {formatINRCompact(latestBalanceSheet.netWorthInr)}
              </p>
              <p className="text-[11px] text-muted">FY {latestBalanceSheet.fy}</p>
            </div>
          </>
        ) : (
          <>
            <div>
              <p className="text-[11px] font-medium uppercase tracking-wider text-muted">Initial Capital</p>
              <p className="mt-1 text-[16px] font-semibold text-ink tabular-nums">
                {capital.initialCapitalInr !== null ? formatINRCompact(capital.initialCapitalInr) : 'N/A'}
              </p>
              <p className="text-[11px] text-muted">At incorporation</p>
            </div>
            <div>
              <p className="text-[11px] font-medium uppercase tracking-wider text-muted">Equity Raised</p>
              <p className="mt-1 text-[16px] font-semibold text-ink tabular-nums">
                {capital.totalEquityRaisedInr > 0 ? formatINRCompact(capital.totalEquityRaisedInr) : 'None recorded'}
              </p>
              <p className="text-[11px] text-muted tabular-nums">
                {capital.totalSharesAllotted > 0
                  ? `${new Intl.NumberFormat('en-IN').format(capital.totalSharesAllotted)} shares allotted`
                  : 'From share allotments'}
              </p>
            </div>
            <div>
              <p className="text-[11px] font-medium uppercase tracking-wider text-muted">Loans Registered</p>
              <p className="mt-1 text-[16px] font-semibold text-ink tabular-nums">
                {capital.totalLoansRegisteredInr > 0 ? formatINRCompact(capital.totalLoansRegisteredInr) : 'None recorded'}
              </p>
              <p className="text-[11px] text-muted">
                {capital.totalLoansRepaidInr > 0
                  ? `${formatINRCompact(capital.totalLoansRepaidInr)} repaid* (check date)`
                  : 'Balance sheet not in JSON'}
              </p>
            </div>
            <div>
              <p className="text-[11px] font-medium uppercase tracking-wider text-muted">Shareholders</p>
              <p className="mt-1 text-[16px] font-semibold text-ink tabular-nums">
                {governance.latestShareholders !== null ? governance.latestShareholders : 'N/A'}
              </p>
              <p className="text-[11px] text-muted">
                {governance.latestShareholdersFY
                  ? `Latest return FY ${governance.latestShareholdersFY}`
                  : 'No annual return'}
              </p>
            </div>
          </>
        )}
      </div>
    </section>
  );
}

