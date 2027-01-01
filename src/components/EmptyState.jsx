import React from 'react';
import { FolderOpen, Upload, RotateCcw } from 'lucide-react';

export default function EmptyState({ companyName, message, onOpenLoader, onResetDataset, isCustom }) {
  return (
    <div className="mx-auto max-w-2xl px-4 py-16 text-center sm:px-6">
      <div className="rounded border border-hairline bg-surface p-10 shadow-subtle">
        <div className="mx-auto mb-4 flex h-11 w-11 items-center justify-center rounded-full border border-hairline bg-paper text-muted">
          <FolderOpen className="h-5 w-5" />
        </div>
        <h2 className="font-serif text-2xl font-medium text-ink">
          {companyName ? `No filings found for ${companyName}` : 'No filings to analyze'}
        </h2>
        <p className="mt-2 text-[14px] leading-relaxed text-slateink">
          {message || 'The uploaded JSON contains zero filing records. Upload or paste a company filings JSON to generate a business story.'}
        </p>
        <div className="mt-6 flex flex-wrap items-center justify-center gap-3">
          <button
            type="button"
            onClick={onOpenLoader}
            className="inline-flex items-center gap-1.5 rounded bg-ink px-4 py-2 text-[13px] font-medium text-white hover:bg-ink/90"
          >
            <Upload className="h-4 w-4" />
            Load Filings JSON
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

