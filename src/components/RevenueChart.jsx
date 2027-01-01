import React from 'react';
import {
  ResponsiveContainer,
  BarChart,
  Bar,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  Cell,
  ReferenceLine,
} from 'recharts';
import { formatCroresTick, formatINRCompact, formatPercent, isFiniteNumber } from '../utils/formatters.js';

function CustomTooltip({ active, payload }) {
  if (!active || !payload || !payload.length) return null;
  const d = payload[0].payload;

  if (d.isMissing) {
    return (
      <div className="rounded border border-hairline bg-surface p-3 text-[12px] shadow-md">
        <p className="font-semibold text-ink">FY {d.fy}</p>
        <p className="mt-1 text-warning">Missing Accounts filing — not treated as ₹0.</p>
      </div>
    );
  }

  return (
    <div className="max-w-[260px] rounded border border-hairline bg-surface p-3 text-[12px] shadow-md">
      <div className="flex items-center justify-between gap-3">
        <p className="font-semibold text-ink">FY {d.fy}</p>
        <span className="font-mono text-[11px] text-muted">{d.filingId}</span>
      </div>
      <div className="mt-2 space-y-1 tabular-nums">
        <p className="flex justify-between gap-4">
          <span className="text-muted">Revenue</span>
          <span className="font-semibold text-ink">{formatINRCompact(d.revenueInr)}</span>
        </p>
        <p className="flex justify-between gap-4">
          <span className="text-muted">Declared unit</span>
          <span className="text-slateink">{d.isUnitOverridden ? `${d.effectiveUnit}* (hypothetical)` : d.declaredUnit}</span>
        </p>
        {isFiniteNumber(d.revenueGrowthPct) && !d.priorYearIsSuspectedMismatch && (
          <p className="flex justify-between gap-4">
            <span className="text-muted">{d.isDirectYoY ? 'YoY growth' : `${d.gapYears}-yr change`}</span>
            <span className={d.revenueGrowthPct >= 0 ? 'font-medium text-positive' : 'font-medium text-negative'}>
              {formatPercent(d.revenueGrowthPct, { showSign: true })}
            </span>
          </p>
        )}
        {d.priorYearIsSuspectedMismatch && (
          <p className="pt-1 text-[11px] text-warning">
            Raw YoY ({formatPercent(d.revenueGrowthPct, { showSign: true })}) is distorted by suspected unit error in FY {d.comparisonFY}.
          </p>
        )}
        {d.isRevised && (
          <p className="pt-1 text-[11px] text-info">Revised statement selected (supersedes original).</p>
        )}
        {d.isSuspectedMismatch && (
          <p className="pt-1 text-[11px] text-warning">
            Suspected unit mismatch — raw declared unit may be understated by 100×.
          </p>
        )}
      </div>
    </div>
  );
}

export default function RevenueChart({ yearlySeries, mismatchedIds, sensitivityActive }) {
  const data = yearlySeries.map((row) => ({
    ...row,
    // Keep missing years strictly null so Recharts never draws a 0 bar!
    chartRev: row.isMissing ? null : row.revenueInr,
    isSuspectedMismatch: !sensitivityActive && row.filingId && mismatchedIds.has(row.filingId),
  }));

  const missingYears = data.filter((d) => d.isMissing).map((d) => d.fyShort);

  return (
    <div className="flex flex-col rounded border border-hairline bg-surface p-5 shadow-subtle">
      <div className="mb-4 flex flex-wrap items-start justify-between gap-2">
        <div>
          <h3 className="font-serif text-[19px] font-medium text-ink">Revenue Trend</h3>
          <p className="mt-0.5 text-[12px] text-muted">
            Normalized annual revenue across reported financial years (base INR)
          </p>
        </div>
        <div className="flex flex-wrap items-center gap-3 text-[11px] text-muted">
          <span className="inline-flex items-center gap-1.5">
            <span className="h-2.5 w-2.5 rounded-[2px] bg-ink" />
            Reported
          </span>
          {!sensitivityActive && mismatchedIds.size > 0 && (
            <span className="inline-flex items-center gap-1.5">
              <span className="h-2.5 w-2.5 rounded-[2px] bg-warning" />
              Unit flag
            </span>
          )}
          {missingYears.length > 0 && (
            <span className="inline-flex items-center gap-1.5">
              <span className="h-2.5 w-2.5 rounded-[2px] border border-dashed border-muted bg-paper" />
              Missing ({missingYears.join(', ')})
            </span>
          )}
        </div>
      </div>

      <div className="h-[260px] w-full min-w-0 sm:h-[285px]">
        <ResponsiveContainer width="100%" height="100%">
          <BarChart data={data} margin={{ top: 22, right: 10, left: 4, bottom: 4 }}>
            <CartesianGrid stroke="#ECE9E2" strokeDasharray="3 3" vertical={false} />
            {missingYears.map((fyShort) => (
              <ReferenceLine
                key={fyShort}
                x={fyShort}
                stroke="#D97706"
                strokeDasharray="4 3"
                strokeWidth={1.5}
                label={{
                  value: 'No filing',
                  position: 'top',
                  fill: '#B45309',
                  fontSize: 10,
                  fontWeight: 600,
                }}
              />
            ))}
            <XAxis
              dataKey="fyShort"
              axisLine={{ stroke: '#DFDBD2' }}
              tickLine={false}
              tick={{ fill: '#5C6470', fontSize: 11 }}
              tickFormatter={(val) => (missingYears.includes(val) ? `${val}*` : val)}
            />
            <YAxis
              axisLine={false}
              tickLine={false}
              width={56}
              tickFormatter={formatCroresTick}
              tick={{ fill: '#5C6470', fontSize: 11 }}
            />
            <Tooltip content={<CustomTooltip />} cursor={{ fill: 'rgba(20, 33, 61, 0.04)' }} />
            <Bar dataKey="chartRev" radius={[3, 3, 0, 0]} maxBarSize={44} isAnimationActive={false}>
              {data.map((entry) => {
                if (entry.isSuspectedMismatch) {
                  return <Cell key={entry.fy} fill="#D97706" fillOpacity={0.85} />;
                }
                if (entry.isUnitOverridden) {
                  return <Cell key={entry.fy} fill="#D97706" fillOpacity={0.45} stroke="#B45309" strokeDasharray="3 2" strokeWidth={1.5} />;
                }
                return <Cell key={entry.fy} fill="#14213D" />;
              })}
            </Bar>
          </BarChart>
        </ResponsiveContainer>
      </div>

      {missingYears.length > 0 && (
        <p className="mt-2.5 text-[11.5px] text-muted">
          Gap marker: <strong className="font-medium text-ink">{missingYears.join(', ')}</strong> has no Accounts filing and is left empty rather than plotted as zero.
        </p>
      )}
    </div>
  );
}

