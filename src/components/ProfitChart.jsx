import React from 'react';
import {
  ResponsiveContainer,
  ComposedChart,
  Bar,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  ReferenceLine,
  Cell,
} from 'recharts';
import { formatCroresTick, formatINRCompact, formatPercent, isFiniteNumber } from '../utils/formatters.js';

function CustomTooltip({ active, payload }) {
  if (!active || !payload || !payload.length) return null;
  const d = payload[0].payload;

  if (d.isMissing) {
    return (
      <div className="rounded border border-hairline bg-surface p-3 text-[12px] shadow-md">
        <p className="font-semibold text-ink">FY {d.fy}</p>
        <p className="mt-1 text-warning">Missing Accounts filing — excluded from comparison.</p>
      </div>
    );
  }

  const isLoss = isFiniteNumber(d.profitInr) && d.profitInr < 0;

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
          <span className="text-muted">Net {isLoss ? 'Loss' : 'Profit'}</span>
          <span className={`font-semibold ${isLoss ? 'text-negative' : 'text-positive'}`}>
            {formatINRCompact(d.profitInr)}
          </span>
        </p>
        <p className="flex justify-between gap-4">
          <span className="text-muted">Net Margin</span>
          <span className="text-slateink">{formatPercent(d.marginPct)}</span>
        </p>
      </div>
    </div>
  );
}

export default function ProfitChart({ yearlySeries }) {
  const data = yearlySeries.map((row) => ({
    ...row,
    chartRev: row.isMissing ? null : row.revenueInr,
    chartProfit: row.isMissing ? null : row.profitInr,
  }));

  const missingYears = data.filter((d) => d.isMissing).map((d) => d.fyShort);

  return (
    <div className="flex flex-col rounded border border-hairline bg-surface p-5 shadow-subtle">
      <div className="mb-4 flex flex-wrap items-start justify-between gap-2">
        <div>
          <h3 className="font-serif text-[19px] font-medium text-ink">Revenue vs Net Profit</h3>
          <p className="mt-0.5 text-[12px] text-muted">
            Side-by-side comparison showing loss years below zero
          </p>
        </div>
        <div className="flex flex-wrap items-center gap-3 text-[11px] text-muted">
          <span className="inline-flex items-center gap-1.5">
            <span className="h-2.5 w-2.5 rounded-[2px] bg-[#64748B]" />
            Revenue
          </span>
          <span className="inline-flex items-center gap-1.5">
            <span className="h-2.5 w-2.5 rounded-[2px] bg-positive" />
            Profit
          </span>
          <span className="inline-flex items-center gap-1.5">
            <span className="h-2.5 w-2.5 rounded-[2px] bg-negative" />
            Loss
          </span>
        </div>
      </div>

      <div className="h-[260px] w-full min-w-0 sm:h-[285px]">
        <ResponsiveContainer width="100%" height="100%">
          <ComposedChart data={data} margin={{ top: 22, right: 10, left: 4, bottom: 4 }} barGap={3}>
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
            <ReferenceLine y={0} stroke="#14213D" strokeOpacity={0.35} strokeWidth={1} />
            <Tooltip content={<CustomTooltip />} cursor={{ fill: 'rgba(20, 33, 61, 0.04)' }} />
            <Bar
              dataKey="chartRev"
              name="Revenue"
              fill="#8B98A8"
              radius={[2, 2, 0, 0]}
              maxBarSize={24}
              isAnimationActive={false}
            />
            <Bar dataKey="chartProfit" name="Net Profit" radius={[2, 2, 0, 0]} maxBarSize={24} isAnimationActive={false}>
              {data.map((entry) => (
                <Cell
                  key={entry.fy}
                  fill={isFiniteNumber(entry.chartProfit) && entry.chartProfit < 0 ? '#B42318' : '#1F6E43'}
                />
              ))}
            </Bar>
          </ComposedChart>
        </ResponsiveContainer>
      </div>

      <p className="mt-2.5 text-[11.5px] text-muted">
        Zero baseline separates net losses (crimson) from profitable years (forest green).
      </p>
    </div>
  );
}

