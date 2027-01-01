import React from 'react';
import {
  ResponsiveContainer,
  LineChart,
  Line,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  ReferenceLine,
} from 'recharts';
import { formatPercent, formatINRCompact, isFiniteNumber } from '../utils/formatters.js';

function CustomTooltip({ active, payload }) {
  if (!active || !payload || !payload.length) return null;
  const d = payload[0].payload;

  if (d.isMissing) {
    return (
      <div className="rounded border border-hairline bg-surface p-3 text-[12px] shadow-md">
        <p className="font-semibold text-ink">FY {d.fy}</p>
        <p className="mt-1 text-warning">Missing Accounts filing — line intentionally broken.</p>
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
          <span className="text-muted">Net Margin</span>
          <span
            className={`font-semibold ${
              isFiniteNumber(d.marginPct)
                ? d.marginPct < 0
                  ? 'text-negative'
                  : 'text-positive'
                : 'text-muted'
            }`}
          >
            {formatPercent(d.marginPct)}
          </span>
        </p>
        <p className="flex justify-between gap-4">
          <span className="text-muted">Net Profit</span>
          <span className="text-slateink">{formatINRCompact(d.profitInr)}</span>
        </p>
        <p className="flex justify-between gap-4">
          <span className="text-muted">Revenue</span>
          <span className="text-slateink">{formatINRCompact(d.revenueInr)}</span>
        </p>
      </div>
    </div>
  );
}

function MarginDot({ cx, cy, payload }) {
  if (cx === undefined || cy === undefined || !isFiniteNumber(payload.marginPct)) return null;
  const isNegative = payload.marginPct < 0;
  return (
    <circle
      cx={cx}
      cy={cy}
      r={4.5}
      fill={isNegative ? '#B42318' : '#1F6E43'}
      stroke="#FFFFFF"
      strokeWidth={1.8}
    />
  );
}

export default function MarginChart({ yearlySeries }) {
  const data = yearlySeries.map((row) => ({
    ...row,
    chartMargin: row.isMissing || !isFiniteNumber(row.marginPct) ? null : Number(row.marginPct.toFixed(2)),
  }));

  const missingYears = data.filter((d) => d.isMissing).map((d) => d.fyShort);

  return (
    <div className="flex flex-col rounded border border-hairline bg-surface p-5 shadow-subtle">
      <div className="mb-4 flex flex-wrap items-start justify-between gap-2">
        <div>
          <h3 className="font-serif text-[19px] font-medium text-ink">Net Profit Margin (%)</h3>
          <p className="mt-0.5 text-[12px] text-muted">
            Net profit as a percentage of revenue; line breaks cleanly across missing years
          </p>
        </div>
        <div className="flex items-center gap-3 text-[11px] text-muted">
          <span className="inline-flex items-center gap-1.5">
            <span className="h-2.5 w-2.5 rounded-full bg-positive" />
            Positive
          </span>
          <span className="inline-flex items-center gap-1.5">
            <span className="h-2.5 w-2.5 rounded-full bg-negative" />
            Negative
          </span>
        </div>
      </div>

      <div className="h-[260px] w-full min-w-0 sm:h-[285px]">
        <ResponsiveContainer width="100%" height="100%">
          <LineChart data={data} margin={{ top: 22, right: 16, left: 4, bottom: 4 }}>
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
              width={48}
              tickFormatter={(v) => `${v}%`}
              tick={{ fill: '#5C6470', fontSize: 11 }}
            />
            <ReferenceLine y={0} stroke="#14213D" strokeDasharray="4 4" strokeOpacity={0.4} />
            <Tooltip content={<CustomTooltip />} />
            <Line
              type="monotone"
              dataKey="chartMargin"
              stroke="#14213D"
              strokeWidth={2}
              connectNulls={false}
              dot={<MarginDot />}
              activeDot={{ r: 6, strokeWidth: 2, stroke: '#14213D', fill: '#FFFFFF' }}
              isAnimationActive={false}
            />
          </LineChart>
        </ResponsiveContainer>
      </div>

      <p className="mt-2.5 text-[11.5px] text-muted">
        Notice that margin stays scale-invariant under unit conversion (e.g., ~8.6% regardless of lakhs vs crores).
      </p>
    </div>
  );
}

