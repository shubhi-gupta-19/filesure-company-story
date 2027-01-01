import React from 'react';
import { AlertOctagon, Upload, RotateCcw } from 'lucide-react';

export default function ErrorState({ errorType, message, onOpenLoader, onResetDataset, isCustom }) {
  const titleMap = {
    empty: 'Input JSON is empty',
    invalid_json: 'Could not parse JSON',
    invalid_schema: 'Unexpected JSON structure',
    unexpected: 'Analysis failed safely',
  };

  return (
    <div className="mx-auto max-w-2xl px-4 py-16 text-center sm:px-6">
      <div className="rounded border border-negative-border bg-surface p-10 shadow-subtle">
        <div className="mx-auto mb-4 flex h-11 w-11 items-center justify-center rounded-full border border-negative-border bg-negative-soft text-negative">
          <AlertOctagon className="h-5 w-5" />
        </div>
        <h2 className="font-serif text-2xl font-medium text-ink">
          {titleMap[errorType] || 'Unable to load filings'}
        </h2>
        <p className="mt-2 font-mono text-[12.5px] leading-relaxed text-negative">
          {message}
        </p>
        <p className="mt-3 text-[13px] text-muted">
          Expected format: <code className="rounded bg-paper px-1.5 py-0.5 font-mono text-[12px] text-ink">{`{ "company": "...", "filings": [ ... ] }`}</code>
        </p>
        <div className="mt-6 flex flex-wrap items-center justify-center gap-3">
          <button
            type="button"
            onClick={onOpenLoader}
            className="inline-flex items-center gap-1.5 rounded bg-ink px-4 py-2 text-[13px] font-medium text-white hover:bg-ink/90"
          >
            <Upload className="h-4 w-4" />
            Try Another JSON
          </button>
          {isCustom && (
            <button
              type="button"
              onClick={onResetDataset}
              className="inline-flex items-center gap-1.5 rounded border border-hairline bg-paper px-4 py-2 text-[13px] font-medium text-ink hover:border-ink/30"
            >
              <RotateCcw className="h-4 w-4" />
              Restore Default Dataset
            </button>
          )}
        </div>
      </div>
    </div>
  );
}

