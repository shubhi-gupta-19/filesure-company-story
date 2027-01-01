import React from 'react';
import RevenueChart from './RevenueChart.jsx';
import ProfitChart from './ProfitChart.jsx';
import MarginChart from './MarginChart.jsx';
import FilingCoverageChart from './FilingCoverageChart.jsx';

export default function ChartsSection({ metrics, sensitivityActive }) {
  if (!metrics.reportedYears.length) return null;

  const mismatchedIds = new Set(
    metrics.suspectedUnitMismatches.map((m) => m.filingId)
  );

  return (
    <section id="charts" className="mx-auto max-w-7xl px-4 pt-10 sm:px-6 lg:px-8">
      <div className="mb-5 flex flex-wrap items-end justify-between gap-2">
        <div>
          <h2 className="font-serif text-2xl font-medium tracking-tight text-ink">Financial Performance</h2>
          <p className="mt-0.5 text-[13px] text-muted">
            Interactive charts using normalized INR values. Missing years are preserved as gaps.
          </p>
        </div>
        {sensitivityActive && (
          <span className="rounded border border-warning-border bg-warning-soft px-2.5 py-1 text-[11.5px] font-medium text-warning">
            Showing unverified hypothetical unit adjustment
          </span>
        )}
      </div>

      <div className="grid grid-cols-1 gap-4 lg:grid-cols-2">
        <RevenueChart
          yearlySeries={metrics.yearlySeries}
          mismatchedIds={mismatchedIds}
          sensitivityActive={sensitivityActive}
        />
        <ProfitChart yearlySeries={metrics.yearlySeries} />
        <MarginChart yearlySeries={metrics.yearlySeries} />
        <FilingCoverageChart
          yearlySeries={metrics.yearlySeries}
          capitalEvents={metrics.capital.capitalEvents}
          mismatchedIds={mismatchedIds}
        />
      </div>
    </section>
  );
}

