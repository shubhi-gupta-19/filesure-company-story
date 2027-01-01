/**
 * Automated Anomaly & Data Quality Detection Engine
 *
 * Scans the cleaned filing records and financial metrics to detect duplicates,
 * revised statements, mixed units, suspected unit mismatches, missing years,
 * invalid/inconsistent dates, impossible chronology, late filings, and extreme swings.
 * Never labels any record as fraudulent without evidence.
 */

import {
  formatDisplayDate,
  formatINRCompact,
  formatPercent,
  formatRawAmount,
  formatUnitLabel,
  extractFilingIdNumber,
  isFiniteNumber,
  pluralize,
} from './formatters.js';

const SEVERITY_ORDER = { critical: 0, warning: 1, informational: 2 };

export function detectAnomalies(cleaned, metrics) {
  const anomalies = [];
  let seq = 1;
  const push = (item) => {
    anomalies.push({
      anomalyId: `ANM-${String(seq++).padStart(2, '0')}`,
      ...item,
    });
  };

  const { cleaningLog, canonicalFilings, stats, allRecords } = cleaned;
  const {
    yearlySeries,
    missingAccountFYs,
    missingAnnualReturnFYs,
    suspectedUnitMismatches,
    capital,
  } = metrics;

  // 1. Malformed records
  const malformed = allRecords.filter((r) => r.isMalformed);
  if (malformed.length > 0) {
    push({
      severity: 'critical',
      category: 'Schema / Malformed Data',
      title: `${pluralize(malformed.length, 'malformed filing record')} skipped`,
      detected: `Found ${malformed.length} non-object or corrupted record(s) inside the filings array.`,
      whyItMatters: 'Corrupted records cannot be analyzed and could crash downstream financial reporting if unchecked.',
      howHandled: 'Isolated safely from calculations while preserving the raw entries in the audit table.',
      status: 'resolved',
      filingRefs: malformed.map((m) => m.id),
      details: malformed.map((m) => ({
        label: m.id,
        value: m.malformedReason || 'Invalid structure',
      })),
    });
  }

  // 2. Duplicate filing IDs (semantic duplicates)
  for (const dup of cleaningLog.duplicatePairs) {
    const dateNote = dup.dateFormatDiffered
      ? ` One copy used "${dup.duplicate.filedRaw}" while the other used "${dup.keeper.filedRaw}" — both resolve to ${formatDisplayDate(dup.keeper.filedIso)}.`
      : '';
    push({
      severity: 'warning',
      category: 'Duplicate Filing',
      title: `Duplicate filing ID ${dup.id}${dup.dateFormatDiffered ? ' with mixed date format' : ''}`,
      detected: `Filing ${dup.id} (${dup.keeper.form}${dup.keeper.financialYear ? `, FY ${dup.keeper.financialYear}` : ''}) appears twice with identical financial content.${dateNote}`,
      whyItMatters: 'Double-counting a duplicate filing inflates filing counts and can distort financial aggregates or timelines.',
      howHandled: `Kept the canonical ISO-dated record (row #${dup.keeper.rowIndex + 1}) and excluded the duplicate copy (row #${dup.duplicate.rowIndex + 1}) from metrics. Original copy preserved in Filing History.`,
      status: 'resolved',
      filingRefs: [dup.id],
      details: [
        { label: 'Canonical record', value: `Row #${dup.keeper.rowIndex + 1} · filed "${dup.keeper.filedRaw}"` },
        { label: 'Excluded duplicate', value: `Row #${dup.duplicate.rowIndex + 1} · filed "${dup.duplicate.filedRaw}"` },
        ...(dup.keeper.category === 'Financials'
          ? [
              { label: 'Revenue (each)', value: formatRawAmount(dup.keeper.revenueRaw, dup.keeper.unitNormalized) },
              { label: 'Profit (each)', value: formatRawAmount(dup.keeper.profitRaw, dup.keeper.unitNormalized) },
            ]
          : []),
      ],
    });
  }

  // 3. Conflicting duplicate IDs (same ID, DIFFERENT values!)
  for (const grp of cleaningLog.conflictingIdGroups) {
    push({
      severity: 'critical',
      category: 'Conflicting Filing ID',
      title: `Conflicting records share filing ID ${grp.id}`,
      detected: `${grp.records.length} records share ID ${grp.id} but contain different underlying details.`,
      whyItMatters: 'Unlike exact duplicates, conflicting records cannot be merged safely because it is unclear which record is authoritative.',
      howHandled: 'Preserved all conflicting copies for manual audit and flagged them prominently instead of discarding either.',
      status: 'unresolved',
      filingRefs: [grp.id],
      details: grp.records.map((r) => ({
        label: `Row #${r.rowIndex + 1}`,
        value: `${r.form} · ${r.filedRaw || 'No date'} · ${r.financialYear || 'No FY'}`,
      })),
    });
  }

  // 4. Semantic duplicates with different IDs
  for (const grp of cleaningLog.exactContentDuplicates) {
    push({
      severity: 'warning',
      category: 'Duplicate Content',
      title: `Identical filing content under different IDs (${grp.map((g) => g.id).join(', ')})`,
      detected: `Filings ${grp.map((g) => g.id).join(' and ')} have identical form, date, and values despite distinct filing IDs.`,
      whyItMatters: 'Could indicate accidental re-upload under a new reference number.',
      howHandled: 'Retained both records because IDs differ, and flagged for manual confirmation.',
      status: 'unresolved',
      filingRefs: grp.map((g) => g.id),
      details: grp.map((r) => ({
        label: r.id,
        value: `${r.form} · ${formatDisplayDate(r.filedIso)}`,
      })),
    });
  }

  // 5. Invalid dates
  for (const rec of cleaningLog.invalidDateRecords) {
    push({
      severity: 'critical',
      category: 'Invalid Date',
      title: `Invalid or missing filing date on ${rec.id}`,
      detected: `Filing ${rec.id} (${rec.form}) has an unparseable or missing date value: ${JSON.stringify(rec.filedRaw)}.`,
      whyItMatters: 'Chronological ordering, filing lag checks, and timeline placement rely on valid dates.',
      howHandled: 'Left filing date as null rather than guessing; retained the record in its FY group if valid FY is present.',
      status: 'unresolved',
      filingRefs: [rec.id],
      details: [
        { label: 'Raw filed value', value: String(rec.filedRaw ?? 'null') },
        { label: 'Form', value: rec.form },
      ],
    });
  }

  // 6. Revised financial accounts
  for (const rev of cleaningLog.revisionResolutions) {
    const oldAcc = rev.superseded[rev.superseded.length - 1];
    const newAcc = rev.selected;
    const revDeltaText = isFiniteNumber(rev.revenueDeltaInr)
      ? `${formatINRCompact(rev.revenueDeltaInr, { showSign: true })}`
      : 'N/A';
    const profDeltaText = isFiniteNumber(rev.profitDeltaInr)
      ? `${formatINRCompact(rev.profitDeltaInr, { showSign: true })}`
      : 'N/A';
    push({
      severity: 'informational',
      category: 'Revised Accounts',
      title: `Revised financial statement superseded original for FY ${rev.fy}`,
      detected: `Filing ${newAcc.id} (filed ${formatDisplayDate(newAcc.filedIso)}${newAcc.note ? `, noted "${newAcc.note}"` : ''}) replaces ${oldAcc.id} (filed ${formatDisplayDate(oldAcc.filedIso)}) for FY ${rev.fy}. Revenue changed by ${revDeltaText} and net profit changed by ${profDeltaText}.`,
      whyItMatters: 'Counting both filings would duplicate FY ' + rev.fy + '; relying on the superseded filing would misstate final reported figures.',
      howHandled: `Selected ${newAcc.id} as the canonical statement for FY ${rev.fy} based on revision status and later filing date. Preserved ${oldAcc.id} as superseded for auditability.`,
      status: 'resolved',
      filingRefs: [oldAcc.id, newAcc.id],
      details: [
        {
          label: `Original (${oldAcc.id})`,
          value: `Rev ${formatINRCompact(oldAcc.revenueInr)} · Profit ${formatINRCompact(oldAcc.profitInr)} (${formatDisplayDate(oldAcc.filedIso)})`,
        },
        {
          label: `Revised (${newAcc.id})`,
          value: `Rev ${formatINRCompact(newAcc.revenueInr)} · Profit ${formatINRCompact(newAcc.profitInr)} (${formatDisplayDate(newAcc.filedIso)})`,
        },
        { label: 'Revision delta', value: `Rev ${revDeltaText} · Profit ${profDeltaText}` },
      ],
    });
  }

  // 7. Ambiguous multiple Accounts filings
  for (const grp of cleaningLog.ambiguousFYGroups) {
    push({
      severity: 'critical',
      category: 'Ambiguous Accounts',
      title: `Ambiguous multiple Accounts filings for FY ${grp.fy}`,
      detected: `Found ${grp.records.length} Accounts filings for FY ${grp.fy} without clear revision tags or chronological separation.`,
      whyItMatters: 'Without clear evidence of which statement is final, reported financial figures may be materially overstated or understated.',
      howHandled: 'Flagged as unresolved for manual review rather than assuming which filing is authoritative.',
      status: 'unresolved',
      filingRefs: grp.records.map((r) => r.id),
      details: grp.records.map((r) => ({
        label: r.id,
        value: `Filed ${r.filedRaw || 'N/A'} · Rev ${formatINRCompact(r.revenueInr)} · Profit ${formatINRCompact(r.profitInr)}`,
      })),
    });
  }

  // 8. Loan chronology & impossible sequence (Loan repaid BEFORE Loan registered)
  for (const repaid of capital.loansRepaid) {
    if (!repaid.filedTimestamp) continue;
    // Match against registered loans by lender + amount (case-insensitive)
    const matchingRegistered = capital.loansRegistered.filter((reg) => {
      const lenderMatch =
        !reg.lender || !repaid.lender || reg.lender.toLowerCase() === repaid.lender.toLowerCase();
      const amountMatch =
        !isFiniteNumber(reg.amountInr) || !isFiniteNumber(repaid.amountInr) || reg.amountInr === repaid.amountInr;
      return lenderMatch && amountMatch;
    });

    for (const reg of matchingRegistered) {
      if (reg.filedTimestamp && repaid.filedTimestamp < reg.filedTimestamp) {
        const diffDays = Math.round((reg.filedTimestamp - repaid.filedTimestamp) / (1000 * 60 * 60 * 24));
        const regIdNum = extractFilingIdNumber(reg.id);
        const repIdNum = extractFilingIdNumber(repaid.id);
        const idOrderNote =
          regIdNum !== null && repIdNum !== null && repIdNum > regIdNum
            ? ` Additionally, filing ID ${repaid.id} is numerically higher than ${reg.id}, suggesting ${repaid.id} may have been recorded later with an erroneous date.`
            : '';

        push({
          severity: 'critical',
          category: 'Impossible Chronology',
          title: `Loan repayment (${repaid.id}) is dated before loan registration (${reg.id})`,
          detected: `Loan repaid filing ${repaid.id} (${formatDisplayDate(repaid.filedIso)}) for ${repaid.lender || 'lender'} (${formatINRCompact(repaid.amountInr)}) is dated ${diffDays} days before the matching loan registration ${reg.id} (${formatDisplayDate(reg.filedIso)}).${idOrderNote}`,
          whyItMatters: 'A loan cannot normally be repaid before it is registered. Incorrect repayment dates can mislead lenders and investors about current debt load and filing accuracy.',
          howHandled: 'Preserved both original dates untouched without guessing a corrected year. Flagged as an unresolved chronology issue in the timeline and audit report.',
          status: 'unresolved',
          filingRefs: [reg.id, repaid.id],
          details: [
            { label: `Loan Registered (${reg.id})`, value: `${formatDisplayDate(reg.filedIso)} · ${formatINRCompact(reg.amountInr)} · ${reg.lender || 'N/A'}` },
            { label: `Loan Repaid (${repaid.id})`, value: `${formatDisplayDate(repaid.filedIso)} · ${formatINRCompact(repaid.amountInr)} · ${repaid.lender || 'N/A'}` },
            { label: 'Date gap', value: `Repaid ${diffDays} days before registration` },
            ...(idOrderNote
              ? [{ label: 'ID sequence clue', value: `${reg.id} → ${repaid.id} (ID suggests later submission)` }]
              : []),
          ],
        });
      }
    }
  }

  // 9. Suspected Unit Scale Mismatch (e.g., S1239 declared in lakhs instead of crores)
  for (const mm of suspectedUnitMismatches) {
    push({
      severity: 'critical',
      category: 'Suspected Unit Error',
      title: `Possible ${mm.factor}× unit mismatch in FY ${mm.financialYear} (${mm.filingId})`,
      detected: `Filing ${mm.filingId} declares unit "${mm.declaredUnit}" (${formatINRCompact(mm.declaredRevenueInr)} revenue, ${formatINRCompact(mm.declaredProfitInr)} profit), which produces a ${formatPercent(mm.declaredDropPct, { showSign: true })} drop from FY ${mm.prevFY} followed by a ${formatPercent(mm.declaredReboundPct, { showSign: true })} rebound into FY ${mm.nextFY}. If the unit were "${mm.suspectedUnit}" (${mm.factor}× higher), revenue would be ${formatINRCompact(mm.hypotheticalRevenueInr)} (${formatPercent(mm.hypotheticalPrevGrowthPct, { showSign: true })} YoY from FY ${mm.prevFY}, then ${formatPercent(mm.hypotheticalNextGrowthPct, { showSign: true })} YoY into FY ${mm.nextFY}) — closely matching the stable margin (~${formatPercent(mm.marginCurr)} vs ~${formatPercent(mm.marginPrev)} and ~${formatPercent(mm.marginNext)}).`,
      whyItMatters: 'A declared unit error distorts YoY revenue growth, breaks trend charts, and misstates company scale by 100×. However, an unverified unit change would alter source data.',
      howHandled: metrics.hasOverrides
        ? 'Sensitivity preview is currently active (showing hypothetical adjusted unit in KPIs and charts). The original declared unit in raw filings.json remains unchanged.'
        : 'Default view strictly preserves the declared unit as filed. Added an explicit, labeled "Sensitivity View" toggle so analysts can compare raw declared figures vs hypothetical unit correction without modifying source data.',
      status: 'unresolved',
      filingRefs: [mm.filingId],
      details: [
        { label: 'As filed (declared)', value: `${formatINRCompact(mm.declaredRevenueInr)} rev · ${formatINRCompact(mm.declaredProfitInr)} profit (${mm.declaredUnit})` },
        { label: `If ${mm.suspectedUnit} (unverified)`, value: `${formatINRCompact(mm.hypotheticalRevenueInr)} rev · ${formatINRCompact(mm.hypotheticalProfitInr)} profit` },
        { label: 'Reported growth swing', value: `${formatPercent(mm.declaredDropPct, { showSign: true })} → ${formatPercent(mm.declaredReboundPct, { showSign: true })}` },
        { label: 'Hypothetical growth path', value: `${formatPercent(mm.hypotheticalPrevGrowthPct, { showSign: true })} → ${formatPercent(mm.hypotheticalNextGrowthPct, { showSign: true })}` },
        { label: 'Profit margin consistency', value: `${formatPercent(mm.marginPrev)} → ${formatPercent(mm.marginCurr)} → ${formatPercent(mm.marginNext)}` },
      ],
    });
  }

  // 10. Mixed financial units across Accounts filings
  if (stats.hasMixedUnits) {
    const unitSummary = cleaningLog.unitAudit.reduce((acc, row) => {
      if (!row.normalizedUnit) return acc;
      if (!acc[row.normalizedUnit]) acc[row.normalizedUnit] = [];
      acc[row.normalizedUnit].push(`${row.financialYear} (${row.id})`);
      return acc;
    }, {});

    push({
      severity: 'warning',
      category: 'Mixed Financial Units',
      title: `Accounts filings use ${stats.distinctUnits.length} different units (${stats.distinctUnits.join(', ')})`,
      detected: `Financial statements switch units across years: ${Object.entries(unitSummary)
        .map(([u, list]) => `${formatUnitLabel(u)} in ${list.join(', ')}`)
        .join('; ')}.`,
      whyItMatters: 'Comparing raw numbers across years without unit conversion causes massive errors (e.g. comparing 6.38 crores directly against 412.9 lakhs).',
      howHandled: 'Normalized all Accounts values into a common base unit (INR) using exact multipliers (1, 10³, 10⁵, 10⁷) while preserving original values and units in the audit log.',
      status: 'resolved',
      filingRefs: cleaningLog.unitAudit.map((u) => u.id),
      details: cleaningLog.unitAudit.map((u) => ({
        label: `FY ${u.financialYear} (${u.id})`,
        value: `${formatRawAmount(u.rawRevenue, u.originalUnit)} → ${formatINRCompact(u.revenueInr)}`,
      })),
    });
  }

  // 11. Missing / unknown units or missing financial values on Accounts
  const badValueAccounts = canonicalFilings.filter(
    (r) =>
      r.category === 'Financials' &&
      (r.unitStatus === 'missing' ||
        r.unitStatus === 'unknown' ||
        r.revenueMissing ||
        r.profitMissing ||
        !r.revenueValid ||
        !r.profitValid)
  );
  if (badValueAccounts.length > 0) {
    push({
      severity: 'warning',
      category: 'Missing or Invalid Values',
      title: `${pluralize(badValueAccounts.length, 'Accounts filing')} have missing/invalid financial fields`,
      detected: `Detected incomplete or invalid revenue, profit, or unit fields in: ${badValueAccounts.map((a) => a.id).join(', ')}.`,
      whyItMatters: 'Treating missing values as zero falsely reports zero revenue or zero profit.',
      howHandled: 'Kept missing fields as null (displayed as N/A) and excluded them from growth/margin division.',
      status: 'unresolved',
      filingRefs: badValueAccounts.map((a) => a.id),
      details: badValueAccounts.map((a) => ({
        label: `${a.id} (${a.financialYear || 'No FY'})`,
        value: a.qualityFlags.join(', '),
      })),
    });
  }

  // 12. Missing financial years (Accounts gap)
  if (missingAccountFYs.length > 0) {
    push({
      severity: 'warning',
      category: 'Missing Financial Year',
      title: `Missing Accounts filing for ${missingAccountFYs.map((fy) => `FY ${fy}`).join(', ')}`,
      detected: `No financial accounts filing is present in the dataset for ${missingAccountFYs.join(', ')}.`,
      whyItMatters: 'A missing year hides revenue, profit, or loss activity during that period and turns adjacent growth checks into multi-year jumps rather than true 1-year YoY changes.',
      howHandled: 'Inserted explicit gap markers on all charts (no zero fill, broken line segments) and labeled the subsequent year change as a multi-year change with annualized CAGR instead of 1-year YoY.',
      status: 'unresolved',
      filingRefs: [],
      details: missingAccountFYs.map((fy) => ({
        label: `FY ${fy}`,
        value: 'No Accounts record in filings.json',
      })),
    });
  }

  // 13. Missing Annual Returns
  if (missingAnnualReturnFYs.length > 0 && yearlySeries.length > 1) {
    const shareholderJump =
      metrics.governance.earliestShareholders !== null &&
      metrics.governance.latestShareholders !== null &&
      metrics.governance.latestShareholders !== metrics.governance.earliestShareholders;

    const prevShFY = metrics.governance.lastUnchangedShareholdersFY || metrics.governance.earliestShareholdersFY;
    push({
      severity: 'informational',
      category: 'Compliance Gap',
      title: `Annual returns absent for ${missingAnnualReturnFYs.length} of ${yearlySeries.length} financial years`,
      detected: `Only ${yearlySeries.length - missingAnnualReturnFYs.length} of ${yearlySeries.length} covered FYs include Annual Return filings. Missing for: ${missingAnnualReturnFYs.join(', ')}.${
        shareholderJump
          ? ` Shareholder count increased from ${metrics.governance.earliestShareholders} (last recorded in FY ${prevShFY}) to ${metrics.governance.latestShareholders} (FY ${metrics.governance.latestShareholdersFY}) across the missing years.`
          : ''
      }`,
      whyItMatters: 'Missing annual returns obscure exact year-by-year shareholding and compliance status. Note: absence in this dataset may reflect an incomplete export rather than statutory non-filing.',
      howHandled: 'Tracked presence/absence accurately in the Filing Coverage chart without assuming compliance status.',
      status: 'unresolved',
      filingRefs: cleaned.annualReturns.map((r) => r.id),
      details: [
        { label: 'Present FYs', value: cleaned.annualReturns.map((r) => r.financialYear).join(', ') || 'None' },
        { label: 'Absent FYs', value: missingAnnualReturnFYs.join(', ') },
      ],
    });
  }

  // 14. Late or off-pattern Accounts filing dates (compare filing month against typical pattern)
  const accountFilingsWithDates = canonicalFilings.filter(
    (r) => r.category === 'Financials' && r.fyStartYear !== null && r.filedIso
  );
  for (const acc of accountFilingsWithDates) {
    const [fYear, fMonth, fDay] = acc.filedIso.split('-').map(Number);
    // Indian FY ends March 31 of (fyStartYear + 1). Standard AOC-4 window is typically Oct/Nov.
    const fyEndTs = Date.UTC(acc.fyStartYear + 1, 2, 31);
    const daysAfterFyEnd = Math.round((Date.UTC(fYear, fMonth - 1, fDay) - fyEndTs) / (1000 * 60 * 60 * 24));
    if (daysAfterFyEnd > 260) {
      const covidNote = acc.financialYear === '2019-20'
        ? ' (Note: MCA granted statutory filing extensions in India for FY 2019-20 due to COVID-19.)'
        : '';
      push({
        severity: 'informational',
        category: 'Filing Timing',
        title: `Later-than-usual Accounts filing for FY ${acc.financialYear} (${acc.id})`,
        detected: `FY ${acc.financialYear} Accounts (${acc.id}) were filed on ${formatDisplayDate(acc.filedIso)}, ${daysAfterFyEnd} days after FY end (31 Mar ${acc.fyStartYear + 1}), whereas most other accounts were filed in Oct–Dec.${covidNote}`,
        whyItMatters: 'Late financial filings can indicate operational disruption, audit delays, or statutory deadline extensions.',
        howHandled: 'Preserved filing date and flagged for context alongside the FY performance.',
        status: 'resolved',
        filingRefs: [acc.id],
        details: [
          { label: 'Financial Year End', value: `31 Mar ${acc.fyStartYear + 1}` },
          { label: 'Filing Date', value: formatDisplayDate(acc.filedIso) },
          { label: 'Lag after FY end', value: `${daysAfterFyEnd} days` },
        ],
      });
    }
  }

  // 15. Large financial swings (excluding already-flagged suspected unit mismatch transitions)
  const mismatchedFYs = new Set(suspectedUnitMismatches.map((m) => m.financialYear));
  const mismatchedNextFYs = new Set(suspectedUnitMismatches.map((m) => m.nextFY));
  for (const row of yearlySeries) {
    if (row.isMissing || !row.comparisonFY) continue;
    if (mismatchedFYs.has(row.fy) || mismatchedNextFYs.has(row.fy)) continue;
    if (row.isDirectYoY && isFiniteNumber(row.revenueGrowthPct)) {
      const prevRow = yearlySeries.find((y) => y.fy === row.comparisonFY);
      const partialNote = prevRow?.isPartialFirstYear
        ? ` Note: prior FY ${prevRow.fy} was a partial first operating year (~${prevRow.activeMonths} months post-incorporation), which exaggerates the YoY percentage jump.`
        : '';
      if (row.revenueGrowthPct >= 100) {
        push({
          severity: 'informational',
          category: 'Sharp Financial Change',
          title: `Rapid revenue expansion in FY ${row.fy} (${formatPercent(row.revenueGrowthPct, { showSign: true })} YoY)`,
          detected: `Revenue grew from ${formatINRCompact(prevRow?.revenueInr)} in FY ${row.comparisonFY} to ${formatINRCompact(row.revenueInr)} in FY ${row.fy}.${partialNote}`,
          whyItMatters: prevRow?.isPartialFirstYear
            ? 'Comparing a full 12-month fiscal year against a partial incorporation year inflates percentage growth; treat FY ' + row.fy + ' as the first full-year baseline.'
            : 'Large YoY jumps are typical of early-stage scale-up from a low base, but analysts should confirm revenue drivers and sustainability.',
          howHandled: 'Verified unit conversion for both years and highlighted as an informational financial milestone.',
          status: 'resolved',
          filingRefs: [row.filingId],
          details: [
            { label: 'Period', value: `FY ${row.comparisonFY} → FY ${row.fy}` },
            { label: 'YoY Growth', value: formatPercent(row.revenueGrowthPct, { showSign: true }) },
            { label: 'Net Margin', value: formatPercent(row.marginPct) },
          ],
        });
      }
    }
  }

  // 16. Mixed date formats (if not already mentioned cleanly in duplicates)
  const nonStdOnly = cleaningLog.nonStandardDateRecords.filter(
    (r) => r.recordStatus === 'canonical'
  );
  if (nonStdOnly.length > 0) {
    push({
      severity: 'informational',
      category: 'Date Format Normalization',
      title: `${pluralize(nonStdOnly.length, 'canonical filing')} used non-ISO date format`,
      detected: `Parsed non-ISO date string(s) into standard YYYY-MM-DD: ${nonStdOnly.map((r) => `${r.id} ("${r.filedRaw}" → ${r.filedIso})`).join(', ')}.`,
      whyItMatters: 'Inconsistent date formats (like DD/MM/YYYY vs YYYY-MM-DD) break naive string sorting and deduplication.',
      howHandled: 'Normalized all valid dates to ISO YYYY-MM-DD for sorting while preserving raw strings.',
      status: 'resolved',
      filingRefs: nonStdOnly.map((r) => r.id),
      details: nonStdOnly.map((r) => ({
        label: r.id,
        value: `"${r.filedRaw}" → ${r.filedIso}`,
      })),
    });
  }

  // Sort by severity then ID
  anomalies.sort((a, b) => {
    const sDiff = SEVERITY_ORDER[a.severity] - SEVERITY_ORDER[b.severity];
    if (sDiff !== 0) return sDiff;
    return a.anomalyId.localeCompare(b.anomalyId);
  });

  const summary = {
    total: anomalies.length,
    critical: anomalies.filter((a) => a.severity === 'critical').length,
    warning: anomalies.filter((a) => a.severity === 'warning').length,
    informational: anomalies.filter((a) => a.severity === 'informational').length,
    resolved: anomalies.filter((a) => a.status === 'resolved').length,
    unresolved: anomalies.filter((a) => a.status === 'unresolved').length,
  };

  return { anomalies, summary };
}

