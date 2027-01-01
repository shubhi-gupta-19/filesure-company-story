import React from 'react';
import { FileSpreadsheet, Upload, Download } from 'lucide-react';

const NAV_LINKS = [
  { href: '#overview', label: 'Overview' },
  { href: '#charts', label: 'Charts' },
  { href: '#insights', label: 'Insights' },
  { href: '#timeline', label: 'Timeline' },
  { href: '#anomalies', label: 'Anomalies' },
  { href: '#filings', label: 'Filings' },
  { href: '#transparency', label: 'Methodology' },
];

export default function NavBar({ anomalyUnresolvedCount = 0, onOpenLoader, onExportSummary, hasData = true }) {
  return (
    <header className="sticky top-0 z-40 border-b border-hairline bg-paper/95 backdrop-blur-sm">
      <div className="mx-auto flex max-w-7xl items-center justify-between gap-4 px-4 py-3 sm:px-6 lg:px-8">
        <a href="#top" className="flex shrink-0 items-center gap-2.5 text-ink">
          <span className="flex h-7 w-7 items-center justify-center rounded border border-ink/15 bg-ink text-white">
            <FileSpreadsheet className="h-3.5 w-3.5" strokeWidth={2} />
          </span>
          <div className="leading-none">
            <span className="font-serif text-[17px] font-semibold tracking-tight text-ink">FileSure</span>
            <span className="hidden text-[11px] font-medium text-muted sm:ml-2 sm:inline sm:border-l sm:border-hairline sm:pl-2">
              Company Story Intelligence
            </span>
          </div>
        </a>

        {hasData && (
          <nav aria-label="Primary sections" className="hidden items-center gap-1 lg:flex">
            {NAV_LINKS.map((link) => (
              <a
                key={link.href}
                href={link.href}
                className="relative rounded px-2.5 py-1.5 text-[13px] font-medium text-slateink transition-colors hover:bg-black/[0.04] hover:text-ink"
              >
                {link.label}
                {link.href === '#anomalies' && anomalyUnresolvedCount > 0 && (
                  <span className="ml-1.5 inline-flex h-4 min-w-[16px] items-center justify-center rounded-full bg-warning-soft px-1 text-[10px] font-semibold text-warning ring-1 ring-inset ring-warning-border tabular-nums">
                    {anomalyUnresolvedCount}
                  </span>
                )}
              </a>
            ))}
          </nav>
        )}

        <div className="flex shrink-0 items-center gap-2">
          {hasData && (
            <button
              type="button"
              onClick={onExportSummary}
              className="hidden items-center gap-1.5 rounded border border-hairline bg-surface px-2.5 py-1.5 text-[12px] font-medium text-slateink transition-colors hover:border-ink/30 hover:text-ink sm:inline-flex"
              title="Download cleaned analysis JSON"
            >
              <Download className="h-3.5 w-3.5" />
              Export JSON
            </button>
          )}
          <button
            type="button"
            onClick={onOpenLoader}
            className="inline-flex items-center gap-1.5 rounded border border-ink bg-ink px-3 py-1.5 text-[12px] font-medium text-white transition-colors hover:bg-ink/90"
          >
            <Upload className="h-3.5 w-3.5" />
            <span>Load JSON</span>
          </button>
        </div>
      </div>

      {/* Compact scrollable nav row for tablet / mobile */}
      {hasData && (
        <nav
          aria-label="Mobile section navigation"
          className="flex gap-1 overflow-x-auto border-t border-hairline/80 px-4 py-1.5 lg:hidden"
        >
          {NAV_LINKS.map((link) => (
            <a
              key={link.href}
              href={link.href}
              className="shrink-0 rounded px-2.5 py-1 text-[12px] font-medium text-slateink hover:bg-black/[0.04] hover:text-ink"
            >
              {link.label}
              {link.href === '#anomalies' && anomalyUnresolvedCount > 0 ? ` (${anomalyUnresolvedCount})` : ''}
            </a>
          ))}
        </nav>
      )}
    </header>
  );
}

