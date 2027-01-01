import React, { useState, useRef, useEffect } from 'react';
import { X, Upload, Database, AlertTriangle, RotateCcw } from 'lucide-react';
import { SAMPLE_PRESETS, generateLargeStressDataset } from '../utils/sampleDatasets.js';

export default function DataLoaderModal({ isOpen, onClose, onLoadData, onResetDefault }) {
  const [pasteText, setPasteText] = useState('');
  const [fileError, setFileError] = useState(null);
  const fileInputRef = useRef(null);

  useEffect(() => {
    if (!isOpen) return undefined;
    const onKeyDown = (e) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [isOpen, onClose]);

  if (!isOpen) return null;

  const handleFileChange = (e) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setFileError(null);
    const reader = new FileReader();
    reader.onload = () => {
      onLoadData(String(reader.result || ''), file.name);
      onClose();
    };
    reader.onerror = () => {
      setFileError('Could not read the selected file.');
    };
    reader.readAsText(file);
  };

  const handlePasteSubmit = (e) => {
    e.preventDefault();
    onLoadData(pasteText, 'Pasted JSON');
    onClose();
  };

  const loadPreset = (type) => {
    if (type === 'default') {
      onResetDefault();
      onClose();
      return;
    }
    if (type === 'empty') {
      onLoadData(SAMPLE_PRESETS.empty, 'Empty Dataset Preset');
      onClose();
      return;
    }
    if (type === 'malformed') {
      onLoadData(SAMPLE_PRESETS.malformed, 'Malformed JSON Preset');
      onClose();
      return;
    }
    if (type === 'large') {
      const ds = generateLargeStressDataset(1200);
      onLoadData(ds, '1,200-Filing Stress Test');
      onClose();
    }
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-ink/40 p-4 backdrop-blur-[2px]"
      role="dialog"
      aria-modal="true"
      aria-labelledby="loader-modal-title"
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <div className="max-h-[90vh] w-full max-w-xl overflow-y-auto rounded border border-hairline bg-surface p-6 shadow-lg animate-fade-in">
        <div className="flex items-start justify-between gap-4 border-b border-hairline pb-4">
          <div>
            <h2 id="loader-modal-title" className="font-serif text-xl font-medium text-ink">
              Inspect Any Company Filings JSON
            </h2>
            <p className="mt-1 text-[12.5px] text-muted">
              Processed 100% locally in your browser. Nothing is uploaded to any server.
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="rounded p-1 text-muted hover:bg-black/5 hover:text-ink"
            aria-label="Close modal"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        {/* File Upload */}
        <div className="mt-5">
          <p className="mb-2 text-[12px] font-semibold uppercase tracking-wider text-muted">
            Upload .json File
          </p>
          <input
            ref={fileInputRef}
            type="file"
            accept=".json,application/json"
            onChange={handleFileChange}
            className="hidden"
          />
          <button
            type="button"
            onClick={() => fileInputRef.current?.click()}
            className="flex w-full items-center justify-center gap-2 rounded border border-dashed border-ink/25 bg-paper px-4 py-4 text-[13px] font-medium text-ink transition-colors hover:border-ink/50 hover:bg-black/[0.02]"
          >
            <Upload className="h-4 w-4 text-muted" />
            Choose JSON file from device
          </button>
          {fileError && <p className="mt-1.5 text-[12px] text-negative">{fileError}</p>}
        </div>

        {/* Paste JSON */}
        <form onSubmit={handlePasteSubmit} className="mt-5">
          <label htmlFor="json-paste-area" className="mb-2 block text-[12px] font-semibold uppercase tracking-wider text-muted">
            Or Paste Raw JSON
          </label>
          <textarea
            id="json-paste-area"
            value={pasteText}
            onChange={(e) => setPasteText(e.target.value)}
            rows={5}
            placeholder='{ "company": "Example Pvt Ltd", "filings": [ ... ] }'
            className="w-full rounded border border-hairline bg-paper p-3 font-mono text-[12px] text-ink placeholder:text-muted/60 focus:border-ink focus:outline-none"
          />
          <div className="mt-2.5 flex justify-end">
            <button
              type="submit"
              className="rounded bg-ink px-4 py-1.5 text-[12.5px] font-medium text-white hover:bg-ink/90"
            >
              Analyze JSON
            </button>
          </div>
        </form>

        {/* Edge-case QA Presets */}
        <div className="mt-6 border-t border-hairline pt-4">
          <p className="mb-2.5 text-[12px] font-semibold uppercase tracking-wider text-muted">
            Quick Edge-Case Presets (QA Demo)
          </p>
          <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
            <button
              type="button"
              onClick={() => loadPreset('default')}
              className="flex items-center gap-2 rounded border border-hairline bg-paper px-3 py-2 text-left text-[12.5px] font-medium text-ink hover:border-ink/40"
            >
              <RotateCcw className="h-3.5 w-3.5 shrink-0 text-info" />
              Default filings.json
            </button>
            <button
              type="button"
              onClick={() => loadPreset('large')}
              className="flex items-center gap-2 rounded border border-hairline bg-paper px-3 py-2 text-left text-[12.5px] font-medium text-ink hover:border-ink/40"
            >
              <Database className="h-3.5 w-3.5 shrink-0 text-positive" />
              1,200-Filing Stress Test
            </button>
            <button
              type="button"
              onClick={() => loadPreset('empty')}
              className="flex items-center gap-2 rounded border border-hairline bg-paper px-3 py-2 text-left text-[12.5px] font-medium text-ink hover:border-ink/40"
            >
              <AlertTriangle className="h-3.5 w-3.5 shrink-0 text-warning" />
              Test Empty Filings State
            </button>
            <button
              type="button"
              onClick={() => loadPreset('malformed')}
              className="flex items-center gap-2 rounded border border-hairline bg-paper px-3 py-2 text-left text-[12.5px] font-medium text-ink hover:border-ink/40"
            >
              <AlertTriangle className="h-3.5 w-3.5 shrink-0 text-negative" />
              Test Invalid JSON State
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}

