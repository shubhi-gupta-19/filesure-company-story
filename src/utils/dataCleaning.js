/**
 * Data Cleaning & Normalization Layer
 *
 * Strictly preserves original raw records while producing normalized, typed,
 * audited records ready for financial calculation and anomaly detection.
 */

import { getFYStartYear, isFiniteNumber } from './formatters.js';

export const UNIT_MULTIPLIERS = {
  rupees: 1,
  thousands: 1e3,
  lakhs: 1e5,
  crores: 1e7,
};

const UNIT_ALIASES = {
  rupee: 'rupees',
  rupees: 'rupees',
  inr: 'rupees',
  rs: 'rupees',
  'rs.': 'rupees',
  '₹': 'rupees',
  thousand: 'thousands',
  thousands: 'thousands',
  k: 'thousands',
  lakh: 'lakhs',
  lakhs: 'lakhs',
  lac: 'lakhs',
  lacs: 'lakhs',
  l: 'lakhs',
  crore: 'crores',
  crores: 'crores',
  cr: 'crores',
  crs: 'crores',
};

/**
 * Normalize unit string to one of: 'rupees' | 'thousands' | 'lakhs' | 'crores' | null.
 */
export function normalizeUnit(rawUnit) {
  if (rawUnit === null || rawUnit === undefined || String(rawUnit).trim() === '') {
    return { unit: null, multiplier: null, status: 'missing', rawUnit: rawUnit ?? null };
  }
  const key = String(rawUnit).trim().toLowerCase();
  const unit = UNIT_ALIASES[key] || null;
  if (!unit) {
    return { unit: null, multiplier: null, status: 'unknown', rawUnit };
  }
  return { unit, multiplier: UNIT_MULTIPLIERS[unit], status: 'valid', rawUnit };
}

/**
 * Convert an amount declared in a known unit to base INR.
 * Never turns null/undefined/invalid values into 0.
 */
export function convertToINR(value, rawUnit) {
  if (value === null || value === undefined || value === '') {
    return { inr: null, unitInfo: normalizeUnit(rawUnit), isValid: true, isMissing: true };
  }
  const num = typeof value === 'number' ? value : Number(String(value).replace(/,/g, '').trim());
  if (!Number.isFinite(num)) {
    return { inr: null, unitInfo: normalizeUnit(rawUnit), isValid: false, isMissing: false };
  }
  const unitInfo = normalizeUnit(rawUnit);
  if (unitInfo.status !== 'valid') {
    return { inr: null, unitInfo, isValid: false, isMissing: false };
  }
  // Round to nearest paisa to avoid IEEE 754 noise (e.g. 96.4 * 1e5 = 9640000.000000002)
  const inr = Math.round(num * unitInfo.multiplier * 100) / 100;
  return { inr, unitInfo, isValid: true, isMissing: false };
}

/**
 * Validate real calendar date (prevents 2021-02-30 etc.).
 */
function isRealCalendarDate(year, month, day) {
  if (year < 1850 || year > 2100 || month < 1 || month > 12 || day < 1 || day > 31) {
    return false;
  }
  const dt = new Date(Date.UTC(year, month - 1, day));
  return (
    dt.getUTCFullYear() === year &&
    dt.getUTCMonth() === month - 1 &&
    dt.getUTCDate() === day
  );
}

/**
 * Parse a filing date supporting ISO (YYYY-MM-DD) and common Indian DD/MM/YYYY or DD-MM-YYYY.
 */
export function parseFilingDate(rawDate) {
  if (rawDate === null || rawDate === undefined || String(rawDate).trim() === '') {
    return {
      isoDate: null,
      timestamp: null,
      format: 'missing',
      isNonStandardFormat: false,
      isValid: false,
      raw: rawDate ?? null,
    };
  }
  const trimmed = String(rawDate).trim();

  // ISO format YYYY-MM-DD
  const isoMatch = /^(\d{4})-(\d{2})-(\d{2})$/.exec(trimmed);
  if (isoMatch) {
    const y = Number(isoMatch[1]);
    const m = Number(isoMatch[2]);
    const d = Number(isoMatch[3]);
    if (isRealCalendarDate(y, m, d)) {
      return {
        isoDate: `${String(y).padStart(4, '0')}-${String(m).padStart(2, '0')}-${String(d).padStart(2, '0')}`,
        timestamp: Date.UTC(y, m - 1, d),
        format: 'ISO',
        isNonStandardFormat: false,
        isValid: true,
        raw: rawDate,
      };
    }
    return { isoDate: null, timestamp: null, format: 'invalid_iso', isNonStandardFormat: true, isValid: false, raw: rawDate };
  }

  // Indian format DD/MM/YYYY or DD-MM-YYYY
  const dmyMatch = /^(\d{1,2})[/-](\d{1,2})[/-](\d{4})$/.exec(trimmed);
  if (dmyMatch) {
    const d = Number(dmyMatch[1]);
    const m = Number(dmyMatch[2]);
    const y = Number(dmyMatch[3]);
    if (isRealCalendarDate(y, m, d)) {
      return {
        isoDate: `${String(y).padStart(4, '0')}-${String(m).padStart(2, '0')}-${String(d).padStart(2, '0')}`,
        timestamp: Date.UTC(y, m - 1, d),
        format: 'DD/MM/YYYY',
        isNonStandardFormat: true,
        isValid: true,
        raw: rawDate,
      };
    }
    return { isoDate: null, timestamp: null, format: 'invalid_dmy', isNonStandardFormat: true, isValid: false, raw: rawDate };
  }

  // ISO timestamp fallback (e.g. 2021-01-12T00:00:00Z)
  const isoTsMatch = /^(\d{4})-(\d{2})-(\d{2})T/.exec(trimmed);
  if (isoTsMatch) {
    const y = Number(isoTsMatch[1]);
    const m = Number(isoTsMatch[2]);
    const d = Number(isoTsMatch[3]);
    if (isRealCalendarDate(y, m, d)) {
      return {
        isoDate: `${String(y).padStart(4, '0')}-${String(m).padStart(2, '0')}-${String(d).padStart(2, '0')}`,
        timestamp: Date.UTC(y, m - 1, d),
        format: 'ISO_DATETIME',
        isNonStandardFormat: true,
        isValid: true,
        raw: rawDate,
      };
    }
  }

  return { isoDate: null, timestamp: null, format: 'unrecognized', isNonStandardFormat: true, isValid: false, raw: rawDate };
}

/**
 * Categorize filing form strings into consistent business domains.
 */
export function categorizeForm(form) {
  const f = String(form || '').trim().toLowerCase();
  if (!f) return 'Other';
  if (f.includes('account') || f.includes('aoc-4') || f.includes('financial') || f.includes('balance sheet')) {
    return 'Financials';
  }
  if (f.includes('annual return') || f.includes('mgt-7')) {
    return 'Compliance';
  }
  if (f.includes('incorporat') || f.includes('spice') || f.includes('name change') || f.includes('registered office')) {
    return 'Incorporation';
  }
  if (f.includes('director') || f.includes('dir-12') || f.includes('kmp')) {
    return 'Governance';
  }
  if (f.includes('loan') || f.includes('charge') || f.includes('chg-') || f.includes('debt') || f.includes('borrow')) {
    return 'Debt & Charges';
  }
  if (f.includes('share') || f.includes('allot') || f.includes('pas-3') || f.includes('equity') || f.includes('capital')) {
    return 'Equity & Capital';
  }
  return 'Other';
}

/**
 * Check whether a filing explicitly indicates it is a revised/amended filing.
 */
export function isMarkedRevised(raw) {
  if (!raw || typeof raw !== 'object') return false;
  if (raw.revised === true || raw.is_revised === true) return true;
  const noteText = String(raw.note || raw.remarks || raw.status || '').toLowerCase();
  const formText = String(raw.form || '').toLowerCase();
  return (
    noteText.includes('revised') ||
    noteText.includes('amended') ||
    noteText.includes('restated') ||
    formText.includes('revised') ||
    formText.includes('amended')
  );
}

/**
 * Parse and validate top-level JSON input safely.
 */
export function parseRawInput(input) {
  if (input === null || input === undefined) {
    return { ok: false, errorType: 'empty', message: 'No input data was provided.' };
  }

  let data = input;
  if (typeof input === 'string') {
    const trimmed = input.trim();
    if (!trimmed) {
      return { ok: false, errorType: 'empty', message: 'The JSON input is empty.' };
    }
    try {
      data = JSON.parse(trimmed);
    } catch (err) {
      return {
        ok: false,
        errorType: 'invalid_json',
        message: `Invalid JSON syntax: ${err.message}`,
      };
    }
  }

  if (typeof data !== 'object' || data === null || Array.isArray(data)) {
    // Allow top-level array gracefully if someone passes raw filings array
    if (Array.isArray(data)) {
      return {
        ok: true,
        data: { company: null, note: null, filings: data, schemaAdapted: true },
      };
    }
    return {
      ok: false,
      errorType: 'invalid_schema',
      message: 'Expected a JSON object with a "filings" array (or a JSON array of filings).',
    };
  }

  if (!Array.isArray(data.filings)) {
    if (Object.keys(data).length === 0) {
      return { ok: false, errorType: 'empty', message: 'The JSON object is empty and contains no filings.' };
    }
    return {
      ok: false,
      errorType: 'invalid_schema',
      message: 'Missing required "filings" array in the input JSON.',
    };
  }

  if (data.filings.length === 0) {
    return {
      ok: true,
      data: {
        ...data,
        company: data.company || null,
        note: data.note || null,
        filings: [],
      },
      isEmptyFilings: true,
    };
  }

  return { ok: true, data };
}

/**
 * Create a normalized canonical signature of business content (ignoring date format style)
 * to detect exact/semantic duplicates vs conflicting records sharing an ID.
 */
function buildSemanticSignature(record) {
  const payload = {
    form: record.formNormalized,
    filed: record.filedIso || record.raw?.filed || null,
    fy: record.financialYear || null,
    unit: record.unitNormalized || null,
    revenueInr: record.revenueInr,
    profitInr: record.profitInr,
    capitalInr: record.capitalInr,
    raisedInr: record.raisedInr,
    amountInr: record.amountInr,
    shares: record.shares,
    shareholders: record.shareholders,
    lender: record.lender ? record.lender.toLowerCase() : null,
    name: record.directorName ? record.directorName.toLowerCase() : null,
    directors: Array.isArray(record.directors)
      ? [...record.directors].map((d) => String(d).trim().toLowerCase()).sort()
      : null,
    note: record.note ? record.note.toLowerCase() : null,
  };
  return JSON.stringify(payload);
}

/**
 * Normalize a single raw filing object without throwing even on malformed input.
 */
function normalizeSingleFiling(raw, rowIndex) {
  if (!raw || typeof raw !== 'object' || Array.isArray(raw)) {
    return {
      rowKey: `row-${rowIndex}`,
      rowIndex,
      id: `MALFORMED-${rowIndex + 1}`,
      form: 'Unknown',
      formNormalized: 'unknown',
      category: 'Other',
      filedIso: null,
      filedTimestamp: null,
      filedRaw: null,
      dateInfo: { isValid: false, format: 'missing', isNonStandardFormat: true },
      financialYear: null,
      fyStartYear: null,
      unitRaw: null,
      unitNormalized: null,
      unitStatus: 'missing',
      revenueRaw: null,
      revenueInr: null,
      profitRaw: null,
      profitInr: null,
      revenueValid: true,
      profitValid: true,
      capitalInr: null,
      raisedInr: null,
      amountInr: null,
      shares: null,
      shareholders: null,
      lender: null,
      directorName: null,
      directors: null,
      note: null,
      isMarkedRevised: false,
      isMalformed: true,
      malformedReason: 'Filing entry is not a valid JSON object.',
      recordStatus: 'malformed',
      qualityFlags: ['malformed'],
      raw,
    };
  }

  const id = raw.id !== undefined && raw.id !== null && String(raw.id).trim() !== ''
    ? String(raw.id).trim()
    : `UNASSIGNED-${rowIndex + 1}`;
  const hasMissingId = raw.id === undefined || raw.id === null || String(raw.id).trim() === '';
  const form = raw.form ? String(raw.form).trim() : 'Unspecified';
  const formNormalized = form.toLowerCase();
  const category = categorizeForm(form);
  const dateInfo = parseFilingDate(raw.filed);

  const financialYear = raw.financial_year ? String(raw.financial_year).trim() : null;
  const fyStartYear = financialYear ? getFYStartYear(financialYear) : null;
  const isAccounts = category === 'Financials';

  const unitInfo = isAccounts ? normalizeUnit(raw.unit) : { unit: null, multiplier: null, status: 'not_applicable', rawUnit: raw.unit ?? null };
  const revConv = isAccounts ? convertToINR(raw.revenue, raw.unit) : { inr: null, isValid: true, isMissing: true };
  const profConv = isAccounts ? convertToINR(raw.profit, raw.unit) : { inr: null, isValid: true, isMissing: true };

  // Also parse balance sheet indicators if present in extended datasets
  const assetsConv = isAccounts && raw.total_assets !== undefined ? convertToINR(raw.total_assets, raw.unit) : null;
  const liabilitiesConv = isAccounts && raw.total_liabilities !== undefined ? convertToINR(raw.total_liabilities, raw.unit) : null;
  const debtConv = isAccounts && raw.total_debt !== undefined ? convertToINR(raw.total_debt, raw.unit) : null;
  const equityConv = isAccounts && raw.net_worth !== undefined ? convertToINR(raw.net_worth, raw.unit) : null;

  const qualityFlags = [];
  if (hasMissingId) qualityFlags.push('missing_id');
  if (!dateInfo.isValid) qualityFlags.push('invalid_date');
  else if (dateInfo.isNonStandardFormat) qualityFlags.push('nonstandard_date');
  if (financialYear && fyStartYear === null) qualityFlags.push('invalid_fy');
  if (isAccounts && unitInfo.status === 'missing') qualityFlags.push('missing_unit');
  if (isAccounts && unitInfo.status === 'unknown') qualityFlags.push('unknown_unit');
  if (isAccounts && revConv.isMissing) qualityFlags.push('missing_revenue');
  if (isAccounts && profConv.isMissing) qualityFlags.push('missing_profit');
  if (isAccounts && !revConv.isValid && !revConv.isMissing) qualityFlags.push('invalid_revenue');
  if (isAccounts && !profConv.isValid && !profConv.isMissing) qualityFlags.push('invalid_profit');

  const safeNum = (v) => (isFiniteNumber(v) ? v : v !== null && v !== undefined && v !== '' && Number.isFinite(Number(v)) ? Number(v) : null);

  return {
    rowKey: `${id}__row${rowIndex}`,
    rowIndex,
    id,
    hasMissingId,
    form,
    formNormalized,
    category,
    filedIso: dateInfo.isoDate,
    filedTimestamp: dateInfo.timestamp,
    filedRaw: raw.filed ?? null,
    dateInfo,
    financialYear,
    fyStartYear,
    unitRaw: raw.unit ?? null,
    unitNormalized: unitInfo.unit,
    unitStatus: unitInfo.status,
    revenueRaw: raw.revenue ?? null,
    revenueInr: revConv.inr,
    revenueValid: revConv.isValid,
    revenueMissing: revConv.isMissing,
    profitRaw: raw.profit ?? null,
    profitInr: profConv.inr,
    profitValid: profConv.isValid,
    profitMissing: profConv.isMissing,
    totalAssetsInr: assetsConv?.inr ?? null,
    totalLiabilitiesInr: liabilitiesConv?.inr ?? null,
    totalDebtInr: debtConv?.inr ?? null,
    netWorthInr: equityConv?.inr ?? null,
    capitalInr: safeNum(raw.capital_inr),
    raisedInr: safeNum(raw.raised_inr),
    amountInr: safeNum(raw.amount_inr),
    shares: safeNum(raw.shares),
    shareholders: safeNum(raw.shareholders),
    lender: raw.lender ? String(raw.lender).trim() : null,
    directorName: raw.name ? String(raw.name).trim() : null,
    directors: Array.isArray(raw.directors) ? raw.directors.map((d) => String(d).trim()).filter(Boolean) : null,
    note: raw.note ? String(raw.note).trim() : raw.remarks ? String(raw.remarks).trim() : null,
    isMarkedRevised: isMarkedRevised(raw),
    isMalformed: false,
    malformedReason: null,
    recordStatus: 'canonical',
    supersededBy: null,
    duplicateOf: null,
    revisionOf: null,
    qualityFlags,
    raw,
  };
}

/**
 * Deduplicate records and resolve revised financial accounts without destroying raw records.
 */
export function cleanFilingsDataset(rawData) {
  const rawFilings = Array.isArray(rawData.filings) ? rawData.filings : [];
  const normalizedAll = rawFilings.map((item, idx) => normalizeSingleFiling(item, idx));

  // Step 1: Group by ID to separate exact/semantic duplicates from conflicting duplicate IDs
  const duplicatePairs = [];
  const conflictingIdGroups = [];
  const exactContentDuplicates = [];
  const byId = new Map();

  for (const rec of normalizedAll) {
    if (rec.isMalformed || rec.hasMissingId) continue;
    rec._signature = buildSemanticSignature(rec);
    if (!byId.has(rec.id)) byId.set(rec.id, []);
    byId.get(rec.id).push(rec);
  }

  for (const [id, group] of byId.entries()) {
    if (group.length < 2) continue;

    // Group by semantic signature within same ID
    const sigBuckets = new Map();
    for (const rec of group) {
      if (!sigBuckets.has(rec._signature)) sigBuckets.set(rec._signature, []);
      sigBuckets.get(rec._signature).push(rec);
    }

    const uniqueRepresentations = [];
    for (const bucket of sigBuckets.values()) {
      // Prefer the copy with standard ISO date format as the canonical representative
      const sorted = [...bucket].sort((a, b) => {
        if (a.dateInfo.isNonStandardFormat !== b.dateInfo.isNonStandardFormat) {
          return a.dateInfo.isNonStandardFormat ? 1 : -1;
        }
        return a.rowIndex - b.rowIndex;
      });
      const keeper = sorted[0];
      uniqueRepresentations.push(keeper);

      for (let i = 1; i < sorted.length; i += 1) {
        const dup = sorted[i];
        dup.recordStatus = 'duplicate';
        dup.duplicateOf = keeper.rowKey;
        if (!dup.qualityFlags.includes('duplicate')) dup.qualityFlags.push('duplicate');
        if (!keeper.qualityFlags.includes('had_duplicate')) keeper.qualityFlags.push('had_duplicate');
        duplicatePairs.push({
          id,
          keeper,
          duplicate: dup,
          dateFormatDiffered: keeper.filedRaw !== dup.filedRaw,
        });
      }
    }

    if (uniqueRepresentations.length > 1) {
      // Same ID, different underlying values! Flag as conflicting ID anomaly (do not auto-discard!)
      conflictingIdGroups.push({ id, records: uniqueRepresentations });
      for (const rec of uniqueRepresentations) {
        if (!rec.qualityFlags.includes('conflicting_id')) rec.qualityFlags.push('conflicting_id');
      }
    }
  }

  // Step 2: Detect identical semantic filings with DIFFERENT IDs
  const bySignature = new Map();
  for (const rec of normalizedAll) {
    if (rec.isMalformed || rec.recordStatus === 'duplicate') continue;
    const sig = rec._signature || buildSemanticSignature(rec);
    if (!bySignature.has(sig)) bySignature.set(sig, []);
    bySignature.get(sig).push(rec);
  }
  for (const group of bySignature.values()) {
    if (group.length > 1) {
      exactContentDuplicates.push(group);
      for (const rec of group) {
        if (!rec.qualityFlags.includes('content_duplicate')) rec.qualityFlags.push('content_duplicate');
      }
    }
  }

  // Step 3: Resolve multiple Accounts filings for the same Financial Year
  const accountsByFY = new Map();
  for (const rec of normalizedAll) {
    if (rec.isMalformed || rec.recordStatus === 'duplicate') continue;
    if (rec.category === 'Financials' && rec.financialYear && rec.fyStartYear !== null) {
      if (!accountsByFY.has(rec.financialYear)) accountsByFY.set(rec.financialYear, []);
      accountsByFY.get(rec.financialYear).push(rec);
    }
  }

  const revisionResolutions = [];
  const ambiguousFYGroups = [];

  for (const [fy, group] of accountsByFY.entries()) {
    if (group.length < 2) continue;

    // Sort by filing date ascending, then revision flag, then row index
    const allHaveValidDates = group.every((r) => r.filedTimestamp !== null);
    const anyMarkedRevised = group.some((r) => r.isMarkedRevised);
    const distinctTimestamps = new Set(group.map((r) => r.filedTimestamp).filter((t) => t !== null));

    const sorted = [...group].sort((a, b) => {
      if (a.filedTimestamp !== null && b.filedTimestamp !== null && a.filedTimestamp !== b.filedTimestamp) {
        return a.filedTimestamp - b.filedTimestamp;
      }
      if (a.isMarkedRevised !== b.isMarkedRevised) {
        return a.isMarkedRevised ? 1 : -1;
      }
      return a.rowIndex - b.rowIndex;
    });

    const latest = sorted[sorted.length - 1];
    const earlier = sorted.slice(0, sorted.length - 1);

    // Determine whether resolution is clear or ambiguous
    const latestIsClearlyRevision =
      anyMarkedRevised &&
      latest.isMarkedRevised &&
      allHaveValidDates &&
      distinctTimestamps.size === group.length;

    const latestIsStrictlyLater =
      allHaveValidDates &&
      sorted[sorted.length - 1].filedTimestamp > sorted[sorted.length - 2].filedTimestamp;

    if (latestIsClearlyRevision || latestIsStrictlyLater) {
      latest.revisionOf = earlier.map((r) => r.id);
      if (!latest.qualityFlags.includes('revised_active')) latest.qualityFlags.push('revised_active');

      for (const oldRec of earlier) {
        oldRec.recordStatus = 'superseded';
        oldRec.supersededBy = latest.id;
        if (!oldRec.qualityFlags.includes('superseded')) oldRec.qualityFlags.push('superseded');
      }

      revisionResolutions.push({
        fy,
        selected: latest,
        superseded: earlier,
        explicitlyMarked: latestIsClearlyRevision,
        resolved: latestIsClearlyRevision || latestIsStrictlyLater,
        revenueDeltaInr:
          isFiniteNumber(latest.revenueInr) && isFiniteNumber(earlier[earlier.length - 1].revenueInr)
            ? latest.revenueInr - earlier[earlier.length - 1].revenueInr
            : null,
        profitDeltaInr:
          isFiniteNumber(latest.profitInr) && isFiniteNumber(earlier[earlier.length - 1].profitInr)
            ? latest.profitInr - earlier[earlier.length - 1].profitInr
            : null,
      });
    } else {
      // Ambiguous conflict — still pick latest row only as tentative display or flag strongly
      ambiguousFYGroups.push({ fy, records: sorted });
      for (const rec of sorted) {
        if (!rec.qualityFlags.includes('ambiguous_revision')) rec.qualityFlags.push('ambiguous_revision');
      }
      // Keep the latest marked tentative while flagging ambiguity
      for (const oldRec of earlier) {
        oldRec.recordStatus = 'superseded';
        oldRec.supersededBy = latest.id;
      }
    }
  }

  // Extract company metadata strictly from what exists in JSON (never invent fields!)
  const incorporationFiling = normalizedAll.find(
    (r) => !r.isMalformed && r.recordStatus === 'canonical' && r.category === 'Incorporation'
  );

  const companyMeta = {
    name: rawData.company ? String(rawData.company).trim() : null,
    note: rawData.note ? String(rawData.note).trim() : null,
    cin: rawData.cin || rawData.CIN || null,
    status: rawData.status || null,
    industry: rawData.industry || rawData.activity || null,
    incorporationDate: rawData.incorporation_date || incorporationFiling?.filedIso || null,
    incorporationFilingId: incorporationFiling?.id || null,
    initialCapitalInr: incorporationFiling?.capitalInr ?? null,
    foundingDirectors: incorporationFiling?.directors ?? null,
    isSyntheticNote: Boolean(
      rawData.note &&
        /made up|fictional|synthetic|sample|dummy/i.test(String(rawData.note))
    ),
  };

  // Build active canonical lists
  const canonicalFilings = normalizedAll.filter((r) => r.recordStatus === 'canonical');
  const canonicalAccounts = canonicalFilings
    .filter((r) => r.category === 'Financials' && r.financialYear && r.fyStartYear !== null)
    .sort((a, b) => a.fyStartYear - b.fyStartYear);
  const annualReturns = canonicalFilings
    .filter((r) => r.category === 'Compliance' && r.financialYear && r.fyStartYear !== null)
    .sort((a, b) => a.fyStartYear - b.fyStartYear);

  // Clean up internal signature before returning
  for (const r of normalizedAll) {
    delete r._signature;
  }

  // Unit conversion audit list
  const unitAudit = canonicalAccounts.map((acc) => ({
    id: acc.id,
    financialYear: acc.financialYear,
    originalUnit: acc.unitRaw,
    normalizedUnit: acc.unitNormalized,
    multiplier: acc.unitNormalized ? UNIT_MULTIPLIERS[acc.unitNormalized] : null,
    rawRevenue: acc.revenueRaw,
    revenueInr: acc.revenueInr,
    rawProfit: acc.profitRaw,
    profitInr: acc.profitInr,
    status: acc.unitStatus,
  }));

  const distinctUnits = Array.from(
    new Set(canonicalAccounts.map((a) => a.unitNormalized).filter(Boolean))
  );

  return {
    companyMeta,
    allRecords: normalizedAll,
    canonicalFilings,
    canonicalAccounts,
    annualReturns,
    stats: {
      rawCount: normalizedAll.length,
      canonicalCount: canonicalFilings.length,
      duplicateCount: duplicatePairs.length,
      supersededCount: normalizedAll.filter((r) => r.recordStatus === 'superseded').length,
      malformedCount: normalizedAll.filter((r) => r.recordStatus === 'malformed').length,
      distinctUnits,
      hasMixedUnits: distinctUnits.length > 1,
    },
    cleaningLog: {
      duplicatePairs,
      conflictingIdGroups,
      exactContentDuplicates,
      revisionResolutions,
      ambiguousFYGroups,
      unitAudit,
      nonStandardDateRecords: normalizedAll.filter(
        (r) => !r.isMalformed && r.dateInfo.isValid && r.dateInfo.isNonStandardFormat
      ),
      invalidDateRecords: normalizedAll.filter((r) => !r.isMalformed && !r.dateInfo.isValid),
    },
  };
}

