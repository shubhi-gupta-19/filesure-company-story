import React, { useState, useMemo, useCallback } from 'react';
import defaultFilings from './data/filings.json';
import { analyzeFilings } from './utils/pipeline.js';
import NavBar from './components/NavBar.jsx';
import CompanyHeader from './components/CompanyHeader.jsx';
import FinancialOverview from './components/FinancialOverview.jsx';
import ChartsSection from './components/ChartsSection.jsx';
import BusinessInsights from './components/BusinessInsights.jsx';
import CompanyTimeline from './components/CompanyTimeline.jsx';
import AnomalyReport from './components/AnomalyReport.jsx';
import FilingHistory from './components/FilingHistory.jsx';
import DataQualityPanel from './components/DataQualityPanel.jsx';
import DataLoaderModal from './components/DataLoaderModal.jsx';
import EmptyState from './components/EmptyState.jsx';
import ErrorState from './components/ErrorState.jsx';

export default function App() {
  const [sourceData, setSourceData] = useState(defaultFilings);
  const [customDatasetLabel, setCustomDatasetLabel] = useState(null);
  const [sensitivityActive, setSensitivityActive] = useState(false);
  const [loaderOpen, setLoaderOpen] = useState(false);
  const [highlightedFilingId, setHighlightedFilingId] = useState(null);

  // First pass (strict declared units) to identify any suspected unit mismatches
  const baseReport = useMemo(() => analyzeFilings(sourceData, { unitOverrides: {} }), [sourceData]);

  // Build explicit hypothetical override map ONLY when user toggles sensitivity preview
  const activeOverrides = useMemo(() => {
    if (!sensitivityActive || baseReport.status !== 'ok') return {};
    const map = {};
    for (const mm of baseReport.metrics.suspectedUnitMismatches) {
      map[mm.filingId] = mm.suspectedUnit;
    }
    return map;
  }, [sensitivityActive, baseReport]);

  // Final report (either strict as-filed, or user-requested hypothetical preview)
  const report = useMemo(() => {
    if (!sensitivityActive || Object.keys(activeOverrides).length === 0) return baseReport;
    return analyzeFilings(sourceData, { unitOverrides: activeOverrides });
  }, [sourceData, sensitivityActive, activeOverrides, baseReport]);

  const handleLoadData = useCallback((rawInput, label) => {
    setSensitivityActive(false);
    setHighlightedFilingId(null);
    setSourceData(rawInput);
    setCustomDatasetLabel(label || 'Custom JSON');
  }, []);

  const handleResetDataset = useCallback(() => {
    setSensitivityActive(false);
    setHighlightedFilingId(null);
    setSourceData(defaultFilings);
    setCustomDatasetLabel(null);
  }, []);

  const handleSelectFiling = useCallback((filingId) => {
    setHighlightedFilingId(filingId);
    const el = document.getElementById('filings');
    if (el) {
      el.scrollIntoView({ behavior: 'smooth', block: 'start' });
    }
  }, []);

  const handleExportSummary = useCallback(() => {
    if (report.status !== 'ok') return;
    const payload = {
      exportedAt: new Date().toISOString(),
      sensitivityModeActive: sensitivityActive,
      company: report.cleaned.companyMeta,
      stats: report.cleaned.stats,
      yearlyFinancials: report.metrics.yearlySeries,
      anomalies: report.anomalyReport.anomalies,
      insights: report.insights,
    };
    const blob = new Blob([JSON.stringify(payload, null, 2)], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `${(report.cleaned.companyMeta.name || 'company').toLowerCase().replace(/[^a-z0-9]+/g, '-')}-filesure-summary.json`;
    a.click();
    URL.revokeObjectURL(url);
  }, [report, sensitivityActive]);

  return (
    <div className="min-h-screen bg-paper text-ink">
      <NavBar
        hasData={report.status === 'ok'}
        anomalyUnresolvedCount={report.status === 'ok' ? report.anomalyReport.summary.unresolved : 0}
        onOpenLoader={() => setLoaderOpen(true)}
        onExportSummary={handleExportSummary}
      />

      <main>
        {report.status === 'error' && (
          <ErrorState
            errorType={report.errorType}
            message={report.message}
            onOpenLoader={() => setLoaderOpen(true)}
            onResetDataset={handleResetDataset}
            isCustom={Boolean(customDatasetLabel)}
          />
        )}

        {report.status === 'empty' && (
          <EmptyState
            companyName={report.companyMeta?.name}
            message={report.message}
            onOpenLoader={() => setLoaderOpen(true)}
            onResetDataset={handleResetDataset}
            isCustom={Boolean(customDatasetLabel)}
          />
        )}

        {report.status === 'ok' && (
          <>
            <CompanyHeader
              cleaned={report.cleaned}
              metrics={report.metrics}
              executiveBrief={report.executiveBrief}
              anomalySummary={report.anomalyReport.summary}
              sensitivityActive={sensitivityActive}
              onToggleSensitivity={() => setSensitivityActive((v) => !v)}
              customDatasetLabel={customDatasetLabel}
              onResetDataset={handleResetDataset}
            />
            <FinancialOverview metrics={report.metrics} sensitivityActive={sensitivityActive} />
            <ChartsSection metrics={report.metrics} sensitivityActive={sensitivityActive} />
            <BusinessInsights insights={report.insights} onSelectFiling={handleSelectFiling} />
            <CompanyTimeline timeline={report.timeline} onSelectFiling={handleSelectFiling} />
            <AnomalyReport anomalyReport={report.anomalyReport} onSelectFiling={handleSelectFiling} />
            <FilingHistory
              allRecords={report.cleaned.allRecords}
              anomalyReport={report.anomalyReport}
              highlightedFilingId={highlightedFilingId}
              onClearHighlight={() => setHighlightedFilingId(null)}
            />
            <DataQualityPanel
              cleaned={report.cleaned}
              metrics={report.metrics}
              anomalyReport={report.anomalyReport}
              sensitivityActive={sensitivityActive}
            />
          </>
        )}
      </main>

      <DataLoaderModal
        isOpen={loaderOpen}
        onClose={() => setLoaderOpen(false)}
        onLoadData={handleLoadData}
        onResetDefault={handleResetDataset}
      />
    </div>
  );
}

