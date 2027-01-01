/**
 * End-to-End Safe Pipeline Orchestrator
 *
 * Parses raw input, runs data cleaning, financial metrics, anomaly detection,
 * and dynamic storytelling — guaranteeing malformed or edge-case inputs never crash the UI.
 */

import { parseRawInput, cleanFilingsDataset } from './dataCleaning.js';
import { computeFinancialMetrics } from './financialMetrics.js';
import { detectAnomalies } from './anomalyDetection.js';
import {
  generateExecutiveBrief,
  generateTimeline,
  generateBusinessInsights,
} from './storyGenerator.js';

export function analyzeFilings(rawInput, options = {}) {
  const { unitOverrides = {} } = options;

  try {
    const parsed = parseRawInput(rawInput);
    if (!parsed.ok) {
      return {
        status: 'error',
        errorType: parsed.errorType,
        message: parsed.message,
      };
    }

    if (parsed.isEmptyFilings) {
      return {
        status: 'empty',
        companyMeta: {
          name: parsed.data.company || null,
          note: parsed.data.note || null,
        },
        message: 'The dataset contains a valid structure, but the "filings" array is empty.',
      };
    }

    const cleaned = cleanFilingsDataset(parsed.data);
    const metrics = computeFinancialMetrics(cleaned, unitOverrides);
    const anomalyReport = detectAnomalies(cleaned, metrics);
    const executiveBrief = generateExecutiveBrief(cleaned, metrics, anomalyReport);
    const timeline = generateTimeline(cleaned, metrics, anomalyReport);
    const insights = generateBusinessInsights(cleaned, metrics);

    return {
      status: 'ok',
      cleaned,
      metrics,
      anomalyReport,
      executiveBrief,
      timeline,
      insights,
      schemaAdapted: Boolean(parsed.data.schemaAdapted),
    };
  } catch (err) {
    return {
      status: 'error',
      errorType: 'unexpected',
      message: `Unable to analyze the provided dataset: ${err.message}`,
    };
  }
}

