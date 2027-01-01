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
} from 'recharts';
import { formatCroresTick, formatDisplayDate, formatINRCompact } from '../utils/formatters.js';

function CapitalTooltip({ active, payload }) {
  if (!active || !payload || !payload.length) return null;
  const d = payload[0].payload;
  return (
    <div className="max-w-[240px] rounded border border-hairline bg-surface p-3 text-[12px] shadow-md">
      <div className="flex items-center justify-between gap-2">
        <p className="font-semibold text-ink">{d.label}</p>
        <span className="font-mono text-[11px] text-muted">{d.filingId}</span>
      </div>
      <div className="mt-2 space-y-1 tabular-nums">
        <p className="flex justify-between gap-3">
          <span className="text-muted">Amount</span>
          <span className="font-semibold text-ink">{formatINRCompact(d.amountInr)}</span>
        </p>
        {d.date && (
          <p className="flex justify-between gap-3">
            <span className="text-muted">Date filed</span>
            <span className="text-slateink">{formatDisplayDate(d.date)}</span>
          </p>
        )}
        {d.type === 'Debt Repaid' && (
          <p className="pt-1 text-[11px] text-warning">*Verify date — flagged in anomaly report if before registration.</p>
        )}
      </div>
    </div>
  );
}

export default function FilingCoverageChart({ yearlySeries, capitalEvents, mismatchedIds }) {
  const hasCapitalEvents = capitalEvents && capitalEvents.length > 0;

  return (
    <div className="flex flex-col justify-between rounded border border-hairline bg-surface p-5 shadow-subtle">
      <div>
        <div className="mb-3">
          <h3 className="font-serif text-[19px] font-medium text-ink">Capital Events & Filing Coverage</h3>
          <p className="mt-0.5 text-[12px] text-muted">
            Equity/debt milestones alongside annual Accounts and Return availability
          </p>
        </div>

        {hasCapitalEvents ? (
          <div className="h-[155px] w-full min-w-0">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={capitalEvents} margin={{ top: 8, right: 8, left: 4, bottom: 2 }}>
                <CartesianGrid stroke="#ECE9E2" strokeDasharray="3 3" vertical={false} />
                <XAxis
                  dataKey="label"
                  axisLine={{ stroke: '#DFDBD2' }}
                  tickLine={false}
                  tick={{ fill: '#5C6470', fontSize: 10.5 }}
                />
                <YAxis
                  axisLine={false}
                  tickLine={false}
                  width={50}
                  tickFormatter={formatCroresTick}
                  tick={{ fill: '#5C6470', fontSize: 10.5 }}
                />
                <Tooltip content={<CapitalTooltip />} cursor={{ fill: 'rgba(20, 33, 61, 0.04)' }} />
                <Bar dataKey="amountInr" radius={[3, 3, 0, 0]} maxBarSize={38} isAnimationActive={false}>
                  {capitalEvents.map((ev, idx) => {
                    const colorMap = {
                      Capital: '#14213D',
                      'Equity Raised': '#1F6E43',
                      'Debt Taken': '#1D4E89',
                      'Debt Repaid': '#D97706',
                    };
                    return <Cell key={idx} fill={colorMap[ev.type] || '#475467'} />;
                  })}
                </Bar>
              </BarChart>
            </ResponsiveContainer>
          </div>
        ) : (
          <div className="flex h-[120px] items-center justify-center rounded border border-dashed border-hairline bg-paper text-[12px] text-muted">
            No capital or loan filings in this dataset.
          </div>
        )}
      </div>

      {/* Annual Filing Coverage Matrix */}
      <div className="mt-4 border-t border-hairline pt-3">
        <div className="mb-2 flex items-center justify-between text-[11px]">
          <span className="font-semibold uppercase tracking-wider text-muted">Annual Filing Coverage</span>
          <span className="text-muted">A = Accounts · R = Return</span>
        </div>
        <div className="flex gap-1.5 overflow-x-auto pb-1">
          {yearlySeries.map((row) => {
            const hasFlag = row.filingId && mismatchedIds.has(row.filingId);
            return (
              <div
                key={row.fy}
                className="flex min-w-[46px] flex-1 flex-col items-center rounded border border-hairline bg-paper px-1 py-1.5 text-center"
                title={`FY ${row.fy}: Accounts ${row.isMissing ? 'Missing' : row.isRevised ? 'Revised' : 'Present'}, Annual Return ${row.hasAnnualReturn ? 'Present' : 'Absent'}`}
              >
                <span className="text-[10px] font-medium text-slateink tabular-nums">{row.fyShort}</span>
                <div className="mt-1.5 flex gap-1">
                  <span
                    className={`flex h-4 w-4 items-center justify-center rounded-[2px] text-[9px] font-bold ${
                      row.isMissing
                        ? 'border border-dashed border-negative/50 bg-negative-soft text-negative'
                        : hasFlag
                          ? 'bg-warning text-white'
                          : row.isRevised
                            ? 'bg-info text-white'
                            : 'bg-positive text-white'
                    }`}
                  >
                    A
                  </span>
                  <span
                    className={`flex h-4 w-4 items-center justify-center rounded-[2px] text-[9px] font-bold ${
                      row.hasAnnualReturn
                        ? 'bg-ink text-white'
                        : 'border border-dashed border-muted/50 bg-surface text-muted'
                    }`}
                  >
                    R
                  </span>
                </div>
              </div>
            );
          })}
        </div>
      </div>
    </div>
  );
}

