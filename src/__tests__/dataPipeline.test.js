import { describe, it, expect } from 'vitest';
import realFilings from '../data/filings.json';
import {
  convertToINR,
  normalizeUnit,
  parseFilingDate,
  cleanFilingsDataset,
} from '../utils/dataCleaning.js';
import {
  calcGrowth,
  calcMargin,
  computeFinancialMetrics,
} from '../utils/financialMetrics.js';
import { analyzeFilings } from '../utils/pipeline.js';
import { generateLargeStressDataset } from '../utils/sampleDatasets.js';
import { formatINR, formatINRCompact, formatPercent } from '../utils/formatters.js';

describe('Financial Unit Conversions & Formatters', () => {
  it('normalizes rupees, thousands, lakhs, and crores accurately to INR', () => {
    expect(convertToINR(1840000, 'rupees').inr).toBe(1840000);
    expect(convertToINR(50, 'thousands').inr).toBe(50000);
    expect(convertToINR(96.4, 'lakhs').inr).toBe(9640000);
    expect(convertToINR(6.38, 'crores').inr).toBe(63800000);
    expect(convertToINR(1124.6, 'lakhs').inr).toBe(112460000);
    expect(convertToINR(-22.6, 'lakhs').inr).toBe(-2260000);
    expect(convertToINR(0.54, 'crores').inr).toBe(5400000);
  });

  it('never converts missing or null values to zero', () => {
    const res = convertToINR(null, 'lakhs');
    expect(res.inr).toBeNull();
    expect(res.isMissing).toBe(true);
    expect(normalizeUnit('invalid_unit').status).toBe('unknown');
    expect(convertToINR(100, 'unknown').inr).toBeNull();
  });

  it('formats Indian currency with commas, Lakhs, and Crores', () => {
    expect(formatINR(112460000)).toBe('₹11,24,60,000');
    expect(formatINR(-310000)).toBe('-₹3,10,000');
    expect(formatINRCompact(112460000)).toBe('₹11.25 Cr');
    expect(formatINRCompact(9640000)).toBe('₹96.40 L');
    expect(formatINRCompact(77000)).toBe('₹77,000');
    expect(formatINRCompact(-4500)).toBe('-₹4,500');
    expect(formatINRCompact(null)).toBe('N/A');
    expect(formatPercent(NaN)).toBe('N/A');
  });
});

describe('Date Parsing & Validation', () => {
  it('parses ISO and DD/MM/YYYY into identical ISO strings', () => {
    const iso = parseFilingDate('2019-10-29');
    const dmy = parseFilingDate('29/10/2019');
    expect(iso.isValid).toBe(true);
    expect(iso.isNonStandardFormat).toBe(false);
    expect(dmy.isValid).toBe(true);
    expect(dmy.isNonStandardFormat).toBe(true);
    expect(dmy.isoDate).toBe(iso.isoDate);
  });

  it('rejects impossible calendar dates and malformed strings', () => {
    expect(parseFilingDate('2021-02-30').isValid).toBe(false);
    expect(parseFilingDate('99/99/2020').isValid).toBe(false);
    expect(parseFilingDate('not-a-date').isValid).toBe(false);
    expect(parseFilingDate(null).isValid).toBe(false);
  });
});

describe('Financial Calculations Edge Cases', () => {
  it('computes revenue growth safely and avoids NaN/Infinity', () => {
    expect(calcGrowth(120, 100).value).toBeCloseTo(20, 4);
    expect(calcGrowth(100, 0).value).toBeNull();
    expect(calcGrowth(100, 0).reason).toContain('zero');
    expect(calcGrowth(50, -20).value).toBeNull();
    expect(calcGrowth(50, -20).absoluteChange).toBe(70);
    expect(calcGrowth(null, 100).value).toBeNull();
  });

  it('computes profit margin safely with zero revenue and negative profit', () => {
    expect(calcMargin(18.2, 214.7).value).toBeCloseTo(8.4769, 3);
    expect(calcMargin(-22.6, 198.3).value).toBeCloseTo(-11.3969, 3);
    expect(calcMargin(5, 0).value).toBeNull();
    expect(calcMargin(5, -10).value).toBeNull();
    expect(calcMargin(null, 100).value).toBeNull();
  });
});

describe('Real Dataset (Tarangini Packaging Private Limited)', () => {
  const report = analyzeFilings(realFilings);

  it('runs cleanly and extracts exact company metadata', () => {
    expect(report.status).toBe('ok');
    expect(report.cleaned.companyMeta.name).toBe('Tarangini Packaging Private Limited');
    expect(report.cleaned.companyMeta.incorporationDate).toBe('2016-07-11');
    expect(report.cleaned.companyMeta.initialCapitalInr).toBe(100000);
    expect(report.cleaned.stats.rawCount).toBe(19);
  });

  it('deduplicates S1081 (mixed date formats) while preserving raw audit row', () => {
    expect(report.cleaned.stats.duplicateCount).toBe(1);
    const s1081Copies = report.cleaned.allRecords.filter((r) => r.id === 'S1081');
    expect(s1081Copies.length).toBe(2);
    expect(s1081Copies.filter((r) => r.recordStatus === 'canonical').length).toBe(1);
    expect(s1081Copies.filter((r) => r.recordStatus === 'duplicate').length).toBe(1);
    const canonical = s1081Copies.find((r) => r.recordStatus === 'canonical');
    expect(canonical.filedIso).toBe('2019-10-29');
  });

  it('selects revised S1171 over S1166 for FY 2021-22 without double-counting', () => {
    expect(report.cleaned.cleaningLog.revisionResolutions.length).toBe(1);
    const fy2122 = report.metrics.yearlySeries.find((y) => y.fy === '2021-22');
    expect(fy2122.filingId).toBe('S1171');
    expect(fy2122.revenueInr).toBe(41290000);
    expect(fy2122.profitInr).toBe(2980000);
    const s1166 = report.cleaned.allRecords.find((r) => r.id === 'S1166');
    expect(s1166.recordStatus).toBe('superseded');
    expect(s1166.supersededBy).toBe('S1171');
  });

  it('treats missing FY 2020-21 as null gap (never zero) and marks 2021-22 as 2-year jump', () => {
    expect(report.metrics.missingAccountFYs).toEqual(['2020-21']);
    const fy2021 = report.metrics.yearlySeries.find((y) => y.fy === '2020-21');
    expect(fy2021.isMissing).toBe(true);
    expect(fy2021.revenueInr).toBeNull();
    expect(fy2021.profitInr).toBeNull();
    expect(fy2021.marginPct).toBeNull();

    const fy2122 = report.metrics.yearlySeries.find((y) => y.fy === '2021-22');
    expect(fy2122.gapYears).toBe(2);
    expect(fy2122.isDirectYoY).toBe(false);
    expect(fy2122.cagrPct).not.toBeNull();
  });

  it('normalizes mixed units strictly as declared (FY 2022-23 crores, FY 2023-24 lakhs)', () => {
    const fy2223 = report.metrics.yearlySeries.find((y) => y.fy === '2022-23');
    const fy2324 = report.metrics.yearlySeries.find((y) => y.fy === '2023-24');
    const fy2425 = report.metrics.yearlySeries.find((y) => y.fy === '2024-25');
    expect(fy2223.revenueInr).toBe(63800000);
    expect(fy2324.revenueInr).toBe(891000); // Strictly declared lakhs!
    expect(fy2425.revenueInr).toBe(112460000);
  });

  it('detects impossible loan chronology (S1190 repaid before S1102 registered)', () => {
    const chrono = report.anomalyReport.anomalies.find(
      (a) => a.category === 'Impossible Chronology'
    );
    expect(chrono).toBeDefined();
    expect(chrono.severity).toBe('critical');
    expect(chrono.status).toBe('unresolved');
    expect(chrono.filingRefs).toContain('S1190');
    expect(chrono.filingRefs).toContain('S1102');
  });

  it('flags suspected 100x unit mismatch on S1239 without mutating raw data', () => {
    expect(report.metrics.suspectedUnitMismatches.length).toBe(1);
    const mm = report.metrics.suspectedUnitMismatches[0];
    expect(mm.filingId).toBe('S1239');
    expect(mm.declaredUnit).toBe('lakhs');
    expect(mm.suspectedUnit).toBe('crores');
    expect(mm.hypotheticalRevenueInr).toBe(89100000);

    const anomaly = report.anomalyReport.anomalies.find(
      (a) => a.category === 'Suspected Unit Error'
    );
    expect(anomaly).toBeDefined();
    expect(anomaly.severity).toBe('critical');
    expect(anomaly.status).toBe('unresolved');
  });

  it('computes smooth hypothetical sensitivity view when explicitly requested', () => {
    const sens = analyzeFilings(realFilings, { unitOverrides: { S1239: 'crores' } });
    const fy2324 = sens.metrics.yearlySeries.find((y) => y.fy === '2023-24');
    const fy2425 = sens.metrics.yearlySeries.find((y) => y.fy === '2024-25');
    expect(fy2324.revenueInr).toBe(89100000);
    expect(fy2324.isUnitOverridden).toBe(true);
    expect(fy2324.revenueGrowthPct).toBeCloseTo(39.655, 2);
    expect(fy2425.revenueGrowthPct).toBeCloseTo(26.218, 2);
    // Margin stays completely identical!
    const rawFy2324 = report.metrics.yearlySeries.find((y) => y.fy === '2023-24');
    expect(fy2324.marginPct).toBeCloseTo(rawFy2324.marginPct, 5);
  });

  it('reconstructs board accurately after Arvind Rao left and Farah Khan joined', () => {
    expect(report.metrics.governance.currentDirectors).toEqual(['Meera Joshi', 'Farah Khan']);
    expect(report.metrics.governance.lastUnchangedShareholdersFY).toBe('2017-18');
  });

  it('flags FY 2016-17 as a partial first operating year (~8.7 months)', () => {
    const fy1617 = report.metrics.yearlySeries.find((y) => y.fy === '2016-17');
    expect(fy1617.isPartialFirstYear).toBe(true);
    expect(fy1617.activeMonths).toBeGreaterThan(8);
    expect(fy1617.activeMonths).toBeLessThan(9);
  });

  it('does not present uncritical +12,522% YoY on S1266 timeline entry', () => {
    const s1266Event = report.timeline.find((t) => t.filingId === 'S1266');
    expect(s1266Event.title).toContain('YoY Flagged');
    expect(s1266Event.description).toContain('2-yr change vs clean FY 2022-23');
    expect(s1266Event.description).toContain('distorted by the suspected unit error in S1239');
  });

  it('keeps FY 2019-20 loss insight evidence-based and links loan S1102', () => {
    const lossInsight = report.insights.find((i) => i.title.includes('FY 2019-20'));
    expect(lossInsight).toBeDefined();
    expect(lossInsight.fact).toContain('S1102');
    expect(lossInsight.interpretation).toContain('do not establish');
  });
});

describe('Malformed, Empty, Conflicting & Large Datasets', () => {
  it('handles empty string, empty object, and invalid JSON without throwing', () => {
    expect(analyzeFilings('').status).toBe('error');
    expect(analyzeFilings('{}').status).toBe('error');
    expect(analyzeFilings('{ broken json').status).toBe('error');
    expect(analyzeFilings({ company: 'Zero Co', filings: [] }).status).toBe('empty');
  });

  it('handles malformed entries inside filings array safely', () => {
    const mixed = {
      company: 'Mixed Co',
      filings: [
        null,
        'corrupt',
        { id: 'A1', form: 'Accounts', filed: '2024-99-99', financial_year: '2023-24', unit: 'lakhs', revenue: 100, profit: 10 },
      ],
    };
    const res = analyzeFilings(mixed);
    expect(res.status).toBe('ok');
    expect(res.cleaned.stats.malformedCount).toBe(2);
    expect(res.anomalyReport.anomalies.some((a) => a.category === 'Invalid Date')).toBe(true);
    expect(res.anomalyReport.anomalies.some((a) => a.category === 'Schema / Malformed Data')).toBe(true);
  });

  it('flags conflicting duplicate IDs instead of silently discarding them', () => {
    const conflict = {
      company: 'Conflict Co',
      filings: [
        { id: 'C1', form: 'Accounts', filed: '2024-10-10', financial_year: '2023-24', unit: 'lakhs', revenue: 100, profit: 10 },
        { id: 'C1', form: 'Accounts', filed: '2024-10-10', financial_year: '2023-24', unit: 'lakhs', revenue: 150, profit: 25 },
      ],
    };
    const cleaned = cleanFilingsDataset(conflict);
    expect(cleaned.cleaningLog.conflictingIdGroups.length).toBe(1);
    const metrics = computeFinancialMetrics(cleaned);
    expect(metrics.reportedYears.length).toBe(1);
  });

  it('handles zero revenue, missing financial values, and unknown units safely', () => {
    const edge = {
      company: 'Zero Rev Co',
      filings: [
        { id: 'Z1', form: 'Accounts', filed: '2023-10-10', financial_year: '2022-23', unit: 'lakhs', revenue: 0, profit: -5 },
        { id: 'Z2', form: 'Accounts', filed: '2024-10-10', financial_year: '2023-24', unit: 'lakhs', revenue: 100, profit: null },
        { id: 'Z3', form: 'Accounts', filed: '2025-10-10', financial_year: '2024-25', unit: 'millions', revenue: 50, profit: 5 },
      ],
    };
    const res = analyzeFilings(edge);
    expect(res.status).toBe('ok');
    const y22 = res.metrics.yearlySeries.find((y) => y.fy === '2022-23');
    const y23 = res.metrics.yearlySeries.find((y) => y.fy === '2023-24');
    const y24 = res.metrics.yearlySeries.find((y) => y.fy === '2024-25');
    expect(y22.marginPct).toBeNull();
    expect(y23.revenueGrowthPct).toBeNull(); // division by 0 prevented
    expect(y23.marginPct).toBeNull(); // null profit never coerced to 0
    expect(y24.revenueInr).toBeNull(); // unsupported unit rejected cleanly
    expect(res.anomalyReport.anomalies.some((a) => a.category === 'Missing or Invalid Values')).toBe(true);
  });

  it('flags ambiguous multiple Accounts filings on same date without revision tag', () => {
    const amb = {
      company: 'Ambiguous Co',
      filings: [
        { id: 'A1', form: 'Accounts', filed: '2024-10-20', financial_year: '2023-24', unit: 'lakhs', revenue: 200, profit: 15 },
        { id: 'A2', form: 'Accounts', filed: '2024-10-20', financial_year: '2023-24', unit: 'lakhs', revenue: 240, profit: 18 },
      ],
    };
    const res = analyzeFilings(amb);
    expect(res.status).toBe('ok');
    expect(res.anomalyReport.anomalies.some((a) => a.category === 'Ambiguous Accounts')).toBe(true);
  });

  it('processes a 1,200-filing dataset quickly without crashing', () => {
    const big = generateLargeStressDataset(1200);
    const t0 = performance.now();
    const res = analyzeFilings(big);
    const elapsed = performance.now() - t0;
    expect(res.status).toBe('ok');
    expect(res.cleaned.stats.rawCount).toBe(1200);
    expect(res.metrics.missingAccountFYs).toContain('2020-21');
    expect(elapsed).toBeLessThan(2000);
  });
});

