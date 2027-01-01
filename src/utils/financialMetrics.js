/**
 * Financial Metrics & Series Engine
 *
 * Computes YoY growth, margins, multi-year gaps (CAGR), missing FY detection,
 * suspected unit mismatch sensitivity tests, KPI summaries, and capital metrics.
 * Never turns missing values into zero; safely guards against zero/negative denominators.
 */

import { isFiniteNumber, makeFYLabel, getFYStartYear, formatUnitLabel } from './formatters.js';
import { UNIT_MULTIPLIERS } from './dataCleaning.js';

/**
 * Safely calculate percentage growth: (curr - prev) / prev * 100.
 * Returns { value: number|null, reason: string|null }.
 */
export function calcGrowth(current, previous) {
  if (!isFiniteNumber(current) || !isFiniteNumber(previous)) {
    return { value: null, reason: 'Missing revenue or profit value for comparison period.' };
  }
  if (previous === 0) {
    return { value: null, reason: 'Previous period value is zero (percentage growth undefined).' };
  }
  if (previous < 0) {
    return {
      value: null,
      reason: 'Previous period was negative; percentage growth can be misleading. Showing absolute change instead.',
      absoluteChange: current - previous,
    };
  }
  const pct = ((current - previous) / previous) * 100;
  return {
    value: Number.isFinite(pct) ? pct : null,
    reason: null,
    absoluteChange: current - previous,
  };
}

/**
 * Safely calculate annualized CAGR over n years.
 */
export function calcCAGR(endVal, startVal, years) {
  if (!isFiniteNumber(endVal) || !isFiniteNumber(startVal) || !isFiniteNumber(years) || years <= 0) {
    return null;
  }
  if (startVal <= 0 || endVal <= 0) return null;
  const cagr = (Math.pow(endVal / startVal, 1 / years) - 1) * 100;
  return Number.isFinite(cagr) ? cagr : null;
}

/**
 * Safely calculate net profit margin: profit / revenue * 100.
 */
export function calcMargin(profit, revenue) {
  if (!isFiniteNumber(profit) || !isFiniteNumber(revenue)) {
    return { value: null, reason: 'Missing profit or revenue value.' };
  }
  if (revenue === 0) {
    return { value: null, reason: 'Revenue is zero (margin undefined).' };
  }
  if (revenue < 0) {
    return { value: null, reason: 'Revenue is negative (margin not meaningful).' };
  }
  const margin = (profit / revenue) * 100;
  return { value: Number.isFinite(margin) ? margin : null, reason: null };
}

/**
 * Detect potential unit-scale mismatches (e.g. a filing accidentally labeled 'lakhs'
 * when its figures are consistent with 'crores', causing a ~98% drop and ~10,000% rebound).
 * Returns candidate overrides for transparency & optional sensitivity viewing.
 */
export function detectSuspectedUnitMismatches(canonicalAccounts) {
  const candidates = [];
  const validAccounts = canonicalAccounts.filter(
    (a) => isFiniteNumber(a.revenueInr) && a.revenueInr > 0 && a.unitNormalized
  );

  for (let i = 1; i < validAccounts.length - 1; i += 1) {
    const prev = validAccounts[i - 1];
    const curr = validAccounts[i];
    const next = validAccounts[i + 1];

    const dropRatio = curr.revenueInr / prev.revenueInr;
    const reboundRatio = next.revenueInr / curr.revenueInr;

    // Look for sharp temporary trough or spike surrounded by coherent neighbors
    const isExtremeTrough = dropRatio < 0.05 && reboundRatio > 20;
    const isExtremeSpike = dropRatio > 20 && reboundRatio < 0.05;

    if (!isExtremeTrough && !isExtremeSpike) continue;

    // Test plausible alternate units (e.g., lakhs <-> crores = 100x, thousands <-> lakhs = 100x)
    const rawRev = Number(curr.revenueRaw);
    const rawProf = curr.profitRaw !== null && curr.profitRaw !== undefined ? Number(curr.profitRaw) : null;
    if (!Number.isFinite(rawRev)) continue;

    let bestMatch = null;
    for (const [altUnit, mult] of Object.entries(UNIT_MULTIPLIERS)) {
      if (altUnit === curr.unitNormalized) continue;
      const testRev = rawRev * mult;
      const prevGrowth = (testRev - prev.revenueInr) / prev.revenueInr;
      const nextGrowth = (next.revenueInr - testRev) / testRev;
      // Fit check: alternate unit puts neighbor revenue strictly in order or realistic corridor
      if (testRev > prev.revenueInr * 0.5 && testRev < next.revenueInr * 1.5 && Math.abs(prevGrowth) < 2 && Math.abs(nextGrowth) < 2) {
        const score = Math.abs(prevGrowth) + Math.abs(nextGrowth);
        if (!bestMatch || score < bestMatch.score) {
          bestMatch = {
            unit: altUnit,
            multiplier: mult,
            hypotheticalRevenueInr: Math.round(testRev * 100) / 100,
            hypotheticalProfitInr: rawProf !== null && Number.isFinite(rawProf) ? Math.round(rawProf * mult * 100) / 100 : null,
            prevGrowthPct: prevGrowth * 100,
            nextGrowthPct: nextGrowth * 100,
            factor: mult / UNIT_MULTIPLIERS[curr.unitNormalized],
            score,
          };
        }
      }
    }

    if (bestMatch) {
      const marginPrev = calcMargin(prev.profitInr, prev.revenueInr).value;
      const marginCurr = calcMargin(curr.profitInr, curr.revenueInr).value;
      const marginNext = calcMargin(next.profitInr, next.revenueInr).value;

      candidates.push({
        filingId: curr.id,
        financialYear: curr.financialYear,
        declaredUnit: curr.unitNormalized,
        declaredUnitLabel: formatUnitLabel(curr.unitNormalized),
        suspectedUnit: bestMatch.unit,
        suspectedUnitLabel: formatUnitLabel(bestMatch.unit),
        factor: bestMatch.factor,
        declaredRevenueInr: curr.revenueInr,
        declaredProfitInr: curr.profitInr,
        hypotheticalRevenueInr: bestMatch.hypotheticalRevenueInr,
        hypotheticalProfitInr: bestMatch.hypotheticalProfitInr,
        prevFY: prev.financialYear,
        nextFY: next.financialYear,
        prevRevenueInr: prev.revenueInr,
        nextRevenueInr: next.revenueInr,
        declaredDropPct: (dropRatio - 1) * 100,
        declaredReboundPct: (reboundRatio - 1) * 100,
        hypotheticalPrevGrowthPct: bestMatch.prevGrowthPct,
        hypotheticalNextGrowthPct: bestMatch.nextGrowthPct,
        marginPrev,
        marginCurr,
        marginNext,
        patternType: isExtremeTrough ? 'trough' : 'spike',
      });
    }
  }

  return candidates;
}

/**
 * Compute full financial timeline, KPIs, capital summary, and filing coverage matrix.
 * `unitOverrides`: optional map { [filingId]: 'crores' } for explicit hypothetical sensitivity viewing.
 */
export function computeFinancialMetrics(cleaned, unitOverrides = {}) {
  const { canonicalAccounts, annualReturns, canonicalFilings, companyMeta } = cleaned;
  const suspectedUnitMismatches = detectSuspectedUnitMismatches(canonicalAccounts);

  const hasOverrides = Object.keys(unitOverrides).length > 0;

  // Apply hypothetical overrides ONLY when user explicitly activates sensitivity mode
  const effectiveAccounts = canonicalAccounts.map((acc) => {
    const overrideUnit = unitOverrides[acc.id];
    if (!overrideUnit || !UNIT_MULTIPLIERS[overrideUnit] || !acc.revenueRaw) {
      return { ...acc, isUnitOverridden: false, effectiveUnit: acc.unitNormalized };
    }
    const mult = UNIT_MULTIPLIERS[overrideUnit];
    const revNum = Number(acc.revenueRaw);
    const profNum = acc.profitRaw !== null && acc.profitRaw !== undefined ? Number(acc.profitRaw) : null;
    return {
      ...acc,
      revenueInr: Number.isFinite(revNum) ? Math.round(revNum * mult * 100) / 100 : acc.revenueInr,
      profitInr: profNum !== null && Number.isFinite(profNum) ? Math.round(profNum * mult * 100) / 100 : acc.profitInr,
      effectiveUnit: overrideUnit,
      isUnitOverridden: true,
    };
  });

  // Determine FY span
  const allFYStarts = [
    ...effectiveAccounts.map((a) => a.fyStartYear),
    ...annualReturns.map((r) => r.fyStartYear),
  ].filter((y) => y !== null);

  let minFY = allFYStarts.length ? Math.min(...allFYStarts) : null;
  let maxFY = allFYStarts.length ? Math.max(...allFYStarts) : null;

  // Incorporate incorporation FY if earlier
  if (companyMeta.incorporationDate) {
    const incFY = getFYStartYear(
      (() => {
        const m = /^(\d{4})-(\d{2})/.exec(companyMeta.incorporationDate);
        if (!m) return null;
        const y = Number(m[1]);
        const mo = Number(m[2]);
        return makeFYLabel(mo >= 4 ? y : y - 1);
      })()
    );
    if (incFY !== null && minFY !== null && incFY < minFY) {
      minFY = incFY;
    }
  }

  const accByStart = new Map();
  for (const acc of effectiveAccounts) accByStart.set(acc.fyStartYear, acc);
  const arByStart = new Map();
  for (const ar of annualReturns) arByStart.set(ar.fyStartYear, ar);

  // Track earliest incorporation date & FY to identify a partial first operating year
  const incDateMatch = companyMeta.incorporationDate
    ? /^(\d{4})-(\d{2})-(\d{2})$/.exec(companyMeta.incorporationDate)
    : null;
  const incFYStart = incDateMatch
    ? (() => {
        const y = Number(incDateMatch[1]);
        const mo = Number(incDateMatch[2]);
        return mo >= 4 ? y : y - 1;
      })()
    : null;

  const flaggedMismatchIds = new Set(
    hasOverrides ? [] : suspectedUnitMismatches.map((m) => m.filingId)
  );

  // Build contiguous FY series (explicitly representing missing years as null, never 0!)
  const yearlySeries = [];
  const missingAccountFYs = [];
  const missingAnnualReturnFYs = [];

  if (minFY !== null && maxFY !== null) {
    let lastReportedAcc = null;
    for (let y = minFY; y <= maxFY; y += 1) {
      const fyLabel = makeFYLabel(y);
      const acc = accByStart.get(y) || null;
      const ar = arByStart.get(y) || null;

      if (!acc) {
        missingAccountFYs.push(fyLabel);
      }
      if (!ar) {
        missingAnnualReturnFYs.push(fyLabel);
      }

      if (!acc) {
        yearlySeries.push({
          fy: fyLabel,
          fyShort: `FY${String(y + 1).slice(-2)}`,
          fyStartYear: y,
          isMissing: true,
          filingId: null,
          revenueInr: null,
          profitInr: null,
          revenueCr: null,
          profitCr: null,
          revenueLakhs: null,
          profitLakhs: null,
          marginPct: null,
          marginReason: 'No Accounts filing recorded for this financial year.',
          revenueGrowthPct: null,
          revenueGrowthLabel: 'N/A',
          profitGrowthPct: null,
          gapYears: null,
          isDirectYoY: false,
          cagrPct: null,
          isPartialFirstYear: false,
          activeMonths: null,
          priorYearIsSuspectedMismatch: false,
          hasAnnualReturn: Boolean(ar),
          annualReturnId: ar?.id || null,
          shareholders: ar?.shareholders ?? null,
          isRevised: false,
          isUnitOverridden: false,
          declaredUnit: null,
          effectiveUnit: null,
          totalAssetsInr: null,
          totalLiabilitiesInr: null,
          totalDebtInr: null,
          netWorthInr: null,
          filedIso: null,
        });
        continue;
      }

      const marginInfo = calcMargin(acc.profitInr, acc.revenueInr);
      const gapYears = lastReportedAcc ? acc.fyStartYear - lastReportedAcc.fyStartYear : null;
      const isDirectYoY = gapYears === 1;
      const revGrowth = lastReportedAcc ? calcGrowth(acc.revenueInr, lastReportedAcc.revenueInr) : { value: null, reason: 'First reported financial year.' };
      const profGrowth = lastReportedAcc ? calcGrowth(acc.profitInr, lastReportedAcc.profitInr) : { value: null, reason: 'First reported financial year.' };
      const cagrPct =
        lastReportedAcc && gapYears > 1
          ? calcCAGR(acc.revenueInr, lastReportedAcc.revenueInr, gapYears)
          : null;

      // Partial first FY detection (e.g. incorporated 11 Jul 2016 -> ~8.7 months in FY 2016-17)
      let isPartialFirstYear = false;
      let activeMonths = 12;
      if (incFYStart !== null && y === incFYStart && incDateMatch) {
        const incTs = Date.UTC(Number(incDateMatch[1]), Number(incDateMatch[2]) - 1, Number(incDateMatch[3]));
        const fyStartTs = Date.UTC(y, 3, 1);
        const fyEndTs = Date.UTC(y + 1, 2, 31);
        if (incTs > fyStartTs + 7 * 86400000 && incTs <= fyEndTs) {
          isPartialFirstYear = true;
          activeMonths = Number((((fyEndTs - incTs) / 86400000 + 1) / 30.4375).toFixed(1));
        }
      }

      const priorYearIsSuspectedMismatch = Boolean(
        lastReportedAcc && flaggedMismatchIds.has(lastReportedAcc.id)
      );

      yearlySeries.push({
        fy: fyLabel,
        fyShort: `FY${String(y + 1).slice(-2)}`,
        fyStartYear: y,
        isMissing: false,
        filingId: acc.id,
        revenueInr: acc.revenueInr,
        profitInr: acc.profitInr,
        revenueCr: isFiniteNumber(acc.revenueInr) ? Number((acc.revenueInr / 1e7).toFixed(4)) : null,
        profitCr: isFiniteNumber(acc.profitInr) ? Number((acc.profitInr / 1e7).toFixed(4)) : null,
        revenueLakhs: isFiniteNumber(acc.revenueInr) ? Number((acc.revenueInr / 1e5).toFixed(2)) : null,
        profitLakhs: isFiniteNumber(acc.profitInr) ? Number((acc.profitInr / 1e5).toFixed(2)) : null,
        revenueRaw: acc.revenueRaw,
        profitRaw: acc.profitRaw,
        marginPct: marginInfo.value,
        marginReason: marginInfo.reason,
        revenueGrowthPct: revGrowth.value,
        revenueGrowthReason: revGrowth.reason,
        revenueAbsDeltaInr: revGrowth.absoluteChange ?? null,
        profitGrowthPct: profGrowth.value,
        profitGrowthReason: profGrowth.reason,
        profitAbsDeltaInr:
          lastReportedAcc && isFiniteNumber(acc.profitInr) && isFiniteNumber(lastReportedAcc.profitInr)
            ? acc.profitInr - lastReportedAcc.profitInr
            : null,
        comparisonFY: lastReportedAcc?.financialYear || null,
        comparisonFilingId: lastReportedAcc?.id || null,
        gapYears,
        isDirectYoY,
        cagrPct,
        isPartialFirstYear,
        activeMonths,
        priorYearIsSuspectedMismatch,
        hasAnnualReturn: Boolean(ar),
        annualReturnId: ar?.id || null,
        shareholders: ar?.shareholders ?? null,
        isRevised: Boolean(acc.revisionOf?.length || acc.isMarkedRevised),
        revisionOf: acc.revisionOf || null,
        isUnitOverridden: Boolean(acc.isUnitOverridden),
        declaredUnit: acc.unitNormalized,
        effectiveUnit: acc.effectiveUnit,
        totalAssetsInr: acc.totalAssetsInr,
        totalLiabilitiesInr: acc.totalLiabilitiesInr,
        totalDebtInr: acc.totalDebtInr,
        netWorthInr: acc.netWorthInr,
        filedIso: acc.filedIso,
      });

      lastReportedAcc = acc;
    }
  }

  // Extract latest & previous reported years
  const reportedYears = yearlySeries.filter((y) => !y.isMissing);
  const latest = reportedYears.length ? reportedYears[reportedYears.length - 1] : null;
  const previous = reportedYears.length >= 2 ? reportedYears[reportedYears.length - 2] : null;
  const earliest = reportedYears.length ? reportedYears[0] : null;

  // Check if previous year is flagged as suspected unit mismatch (in raw mode)
  const previousIsSuspectedMismatch = Boolean(
    previous && !hasOverrides && suspectedUnitMismatches.some((m) => m.filingId === previous.filingId)
  );

  // Clean anchor (last non-flagged prior year) for honest secondary comparison
  let cleanAnchor = null;
  if (previousIsSuspectedMismatch && reportedYears.length >= 3) {
    cleanAnchor = reportedYears[reportedYears.length - 3];
  }
  const cleanAnchorGap = latest && cleanAnchor ? latest.fyStartYear - cleanAnchor.fyStartYear : null;
  const cleanAnchorGrowth =
    latest && cleanAnchor ? calcGrowth(latest.revenueInr, cleanAnchor.revenueInr) : null;
  const cleanAnchorCAGR =
    latest && cleanAnchor && cleanAnchorGap > 0
      ? calcCAGR(latest.revenueInr, cleanAnchor.revenueInr, cleanAnchorGap)
      : null;

  // Overall lifetime revenue CAGR (earliest reported -> latest reported)
  const lifetimeSpan = earliest && latest ? latest.fyStartYear - earliest.fyStartYear : 0;
  const lifetimeCAGR =
    earliest && latest && lifetimeSpan > 0
      ? calcCAGR(latest.revenueInr, earliest.revenueInr, lifetimeSpan)
      : null;

  // Capital, equity & loan filings summary
  const shareAllotments = canonicalFilings.filter((r) => r.category === 'Equity & Capital');
  const loansRegistered = canonicalFilings.filter(
    (r) => r.category === 'Debt & Charges' && /register|creat|taken|grant/i.test(r.form)
  );
  const loansRepaid = canonicalFilings.filter(
    (r) => r.category === 'Debt & Charges' && /repaid|satisf|close|release/i.test(r.form)
  );

  const totalEquityRaisedInr = shareAllotments.reduce(
    (sum, r) => (isFiniteNumber(r.raisedInr) ? sum + r.raisedInr : sum),
    0
  );
  const totalLoansRegisteredInr = loansRegistered.reduce(
    (sum, r) => (isFiniteNumber(r.amountInr) ? sum + r.amountInr : sum),
    0
  );
  const totalLoansRepaidInr = loansRepaid.reduce(
    (sum, r) => (isFiniteNumber(r.amountInr) ? sum + r.amountInr : sum),
    0
  );
  const latestShareholdersRow = annualReturns.length ? annualReturns[annualReturns.length - 1] : null;
  const earliestShareholdersRow = annualReturns.length ? annualReturns[0] : null;
  // Find the most recent return still showing the earlier shareholder count (more precise anchor)
  const lastUnchangedShareholdersRow =
    earliestShareholdersRow && latestShareholdersRow && earliestShareholdersRow.shareholders !== latestShareholdersRow.shareholders
      ? [...annualReturns]
          .reverse()
          .find((r) => r.shareholders === earliestShareholdersRow.shareholders) || earliestShareholdersRow
      : earliestShareholdersRow;

  // Reconstruct directors board roster chronologically
  const directorsSet = new Set(companyMeta.foundingDirectors || []);
  const directorEvents = canonicalFilings
    .filter((r) => r.category === 'Governance')
    .sort((a, b) => (a.filedTimestamp ?? 0) - (b.filedTimestamp ?? 0));

  for (const ev of directorEvents) {
    if (!ev.directorName) continue;
    if (/left|resign|cessation|exit|remov/i.test(ev.form)) {
      directorsSet.delete(ev.directorName);
    } else if (/join|appoint/i.test(ev.form)) {
      directorsSet.add(ev.directorName);
    }
  }

  // Peak revenue & profit across reported years (excluding unverified override mismatch check label)
  const peakRevenueYear = reportedYears
    .filter((y) => isFiniteNumber(y.revenueInr))
    .sort((a, b) => b.revenueInr - a.revenueInr)[0] || null;
  const lossYears = reportedYears.filter((y) => isFiniteNumber(y.profitInr) && y.profitInr < 0);

  // Check if balance sheet metrics are available anywhere
  const latestBalanceSheet = [...reportedYears]
    .reverse()
    .find(
      (y) =>
        isFiniteNumber(y.totalAssetsInr) ||
        isFiniteNumber(y.totalLiabilitiesInr) ||
        isFiniteNumber(y.totalDebtInr) ||
        isFiniteNumber(y.netWorthInr)
    ) || null;

  // Build capital events array for the 4th visual chart
  const capitalEvents = [];
  if (isFiniteNumber(companyMeta.initialCapitalInr)) {
    capitalEvents.push({
      label: 'Initial Capital',
      type: 'Capital',
      amountInr: companyMeta.initialCapitalInr,
      amountLakhs: Number((companyMeta.initialCapitalInr / 1e5).toFixed(2)),
      date: companyMeta.incorporationDate,
      filingId: companyMeta.incorporationFilingId,
    });
  }
  for (const s of shareAllotments) {
    if (isFiniteNumber(s.raisedInr)) {
      capitalEvents.push({
        label: 'Share Allotment',
        type: 'Equity Raised',
        amountInr: s.raisedInr,
        amountLakhs: Number((s.raisedInr / 1e5).toFixed(2)),
        date: s.filedIso,
        filingId: s.id,
      });
    }
  }
  for (const l of loansRegistered) {
    if (isFiniteNumber(l.amountInr)) {
      capitalEvents.push({
        label: 'Loan Registered',
        type: 'Debt Taken',
        amountInr: l.amountInr,
        amountLakhs: Number((l.amountInr / 1e5).toFixed(2)),
        date: l.filedIso,
        filingId: l.id,
      });
    }
  }
  for (const l of loansRepaid) {
    if (isFiniteNumber(l.amountInr)) {
      capitalEvents.push({
        label: 'Loan Repaid*',
        type: 'Debt Repaid',
        amountInr: l.amountInr,
        amountLakhs: Number((l.amountInr / 1e5).toFixed(2)),
        date: l.filedIso,
        filingId: l.id,
      });
    }
  }

  // Date span across all filings
  const allValidDates = canonicalFilings
    .map((f) => f.filedIso)
    .filter(Boolean)
    .sort();

  return {
    yearlySeries,
    reportedYears,
    missingAccountFYs,
    missingAnnualReturnFYs,
    suspectedUnitMismatches,
    hasOverrides,
    activeOverrides: unitOverrides,
    reportingPeriod:
      earliest && latest ? `${earliest.fy} to ${latest.fy}` : 'Unavailable',
    filingDateRange:
      allValidDates.length >= 2
        ? { first: allValidDates[0], last: allValidDates[allValidDates.length - 1] }
        : allValidDates.length === 1
          ? { first: allValidDates[0], last: allValidDates[0] }
          : null,
    kpis: {
      latest,
      previous,
      earliest,
      previousIsSuspectedMismatch,
      cleanAnchor,
      cleanAnchorGap,
      cleanAnchorGrowth,
      cleanAnchorCAGR,
      lifetimeSpan,
      lifetimeCAGR,
      peakRevenueYear,
      lossYears,
      latestBalanceSheet,
    },
    capital: {
      initialCapitalInr: companyMeta.initialCapitalInr,
      totalEquityRaisedInr,
      shareAllotmentCount: shareAllotments.length,
      totalSharesAllotted: shareAllotments.reduce((s, r) => (isFiniteNumber(r.shares) ? s + r.shares : s), 0),
      totalLoansRegisteredInr,
      totalLoansRepaidInr,
      loansRegistered,
      loansRepaid,
      capitalEvents,
    },
    governance: {
      currentDirectors: Array.from(directorsSet),
      foundingDirectors: companyMeta.foundingDirectors || [],
      directorEvents,
      latestShareholders: latestShareholdersRow?.shareholders ?? null,
      latestShareholdersFY: latestShareholdersRow?.financialYear ?? null,
      earliestShareholders: earliestShareholdersRow?.shareholders ?? null,
      earliestShareholdersFY: earliestShareholdersRow?.financialYear ?? null,
      lastUnchangedShareholdersFY: lastUnchangedShareholdersRow?.financialYear ?? null,
    },
  };
}

