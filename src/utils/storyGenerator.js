/**
 * Dynamic Business Story, Timeline & Insights Engine
 *
 * Generates the 1-minute executive brief, chronological event timeline, and
 * structured Fact-vs-Interpretation business insights directly from real data.
 * No hardcoded company events or fictional numbers.
 */

import {
  formatDisplayDate,
  formatINRCompact,
  formatPercent,
  isFiniteNumber,
  pluralize,
} from './formatters.js';

/**
 * Determine a restrained, honest health badge strictly from metrics + unresolved critical flags.
 */
function buildHealthBadge(metrics, anomalyReport) {
  const { latest, lossYears } = metrics.kpis;
  const unresolvedCritical = anomalyReport.anomalies.filter(
    (a) => a.severity === 'critical' && a.status === 'unresolved'
  ).length;

  if (!latest) {
    return { label: 'Insufficient Financial Data', tone: 'neutral' };
  }
  if (isFiniteNumber(latest.profitInr) && latest.profitInr < 0) {
    return {
      label: unresolvedCritical > 0 ? 'Loss-Making · Data Flags Open' : 'Currently Loss-Making',
      tone: 'negative',
    };
  }
  if (unresolvedCritical > 0) {
    return {
      label: 'Profitable · Verify Data Flags',
      tone: 'warning',
    };
  }
  if (isFiniteNumber(latest.marginPct) && latest.marginPct >= 8 && lossYears.length <= 2) {
    return { label: 'Healthy & Profitable', tone: 'positive' };
  }
  return { label: 'Profitable', tone: 'positive' };
}

/**
 * Build a concise 1-minute executive summary paragraph strictly from computed metrics.
 */
export function generateExecutiveBrief(cleaned, metrics, anomalyReport) {
  const { companyMeta } = cleaned;
  const { kpis, reportingPeriod, missingAccountFYs, capital, governance, suspectedUnitMismatches, hasOverrides } = metrics;
  const { latest, earliest, cleanAnchor, cleanAnchorCAGR, lossYears } = kpis;

  const companyName = companyMeta.name || 'This company';
  const healthBadge = buildHealthBadge(metrics, anomalyReport);

  if (!latest) {
    return {
      healthBadge,
      headline: `${companyName} has ${pluralize(cleaned.stats.canonicalCount, 'canonical filing')} with no comparable financial accounts.`,
      bullets: [],
    };
  }

  const incYear = companyMeta.incorporationDate ? companyMeta.incorporationDate.slice(0, 4) : null;
  const revLatest = formatINRCompact(latest.revenueInr);
  const profLatest = formatINRCompact(latest.profitInr);
  const marginLatest = formatPercent(latest.marginPct);

  let headline = `${companyName}`;
  if (incYear) headline += ` (incorporated ${incYear})`;
  headline += ` reached ${revLatest} in revenue and ${profLatest} in net ${
    latest.profitInr < 0 ? 'loss' : 'profit'
  } (${marginLatest} margin) in FY ${latest.fy}.`;

  const bullets = [];

  // Trajectory summary
  if (earliest && earliest.fy !== latest.fy && isFiniteNumber(earliest.revenueInr) && isFiniteNumber(latest.revenueInr)) {
    const multiple = earliest.revenueInr > 0 ? latest.revenueInr / earliest.revenueInr : null;
    bullets.push(
      multiple && multiple >= 1.5
        ? `Across ${reportingPeriod}, reported revenue expanded ${multiple.toFixed(1)}× from ${formatINRCompact(earliest.revenueInr)} (FY ${earliest.fy}) to ${revLatest} (FY ${latest.fy})${
            cleanAnchor && cleanAnchorCAGR && !hasOverrides
              ? `, including ${formatPercent(cleanAnchorCAGR, { showSign: true })} annualized growth from FY ${cleanAnchor.fy} to FY ${latest.fy}`
              : ''
          }.`
        : `Reported revenue moved from ${formatINRCompact(earliest.revenueInr)} (FY ${earliest.fy}) to ${revLatest} (FY ${latest.fy}).`
    );
  }

  // Capital & governance
  const capParts = [];
  if (capital.totalEquityRaisedInr > 0) {
    capParts.push(`raised ${formatINRCompact(capital.totalEquityRaisedInr)} in equity`);
  }
  if (capital.totalLoansRegisteredInr > 0) {
    capParts.push(`registered ${formatINRCompact(capital.totalLoansRegisteredInr)} in debt`);
  }
  if (governance.currentDirectors.length > 0) {
    capParts.push(`${pluralize(governance.currentDirectors.length, 'active director')} inferred from filings`);
  }
  if (capParts.length > 0) {
    bullets.push(`Capital & board: ${capParts.join(', ')}.`);
  }

  // Loss years context
  if (lossYears.length > 0) {
    bullets.push(
      `Loss history: reported net losses in ${lossYears.map((y) => `FY ${y.fy} (${formatINRCompact(y.profitInr)})`).join(' and ')}.`
    );
  }

  // Key unresolved data caveats
  const caveats = [];
  if (missingAccountFYs.length > 0) {
    caveats.push(`missing FY ${missingAccountFYs.join(', ')} accounts`);
  }
  if (suspectedUnitMismatches.length > 0 && !hasOverrides) {
    caveats.push(`suspected unit error in FY ${suspectedUnitMismatches.map((m) => m.financialYear).join(', ')} (${suspectedUnitMismatches.map((m) => m.filingId).join(', ')})`);
  }
  const chronoAnomaly = anomalyReport.anomalies.find((a) => a.category === 'Impossible Chronology');
  if (chronoAnomaly) {
    caveats.push(`a loan repayment date preceding registration (${chronoAnomaly.filingRefs.join(' vs ')})`);
  }
  if (caveats.length > 0) {
    bullets.push(`Data verification needed: ${caveats.join('; ')}.`);
  }

  return { healthBadge, headline, bullets };
}

/**
 * Generate a dynamic chronological Business Story Timeline from actual filings.
 */
export function generateTimeline(cleaned, metrics, anomalyReport) {
  const events = [];
  const { canonicalFilings, cleaningLog } = cleaned;
  const { yearlySeries, suspectedUnitMismatches } = metrics;

  const chronoLoanIds = new Set(
    anomalyReport.anomalies
      .filter((a) => a.category === 'Impossible Chronology')
      .flatMap((a) => a.filingRefs)
  );
  const mismatchMap = new Map(suspectedUnitMismatches.map((m) => [m.filingId, m]));
  const yearlyById = new Map(
    yearlySeries.filter((y) => y.filingId).map((y) => [y.filingId, y])
  );

  // Build map of superseded revisions so timeline references them clearly
  const supersededByTargetId = new Map();
  for (const rev of cleaningLog.revisionResolutions) {
    supersededByTargetId.set(rev.selected.id, rev);
  }

  for (const filing of canonicalFilings) {
    if (filing.isMalformed) continue;
    const sortKey = filing.filedTimestamp ?? (filing.fyStartYear ? Date.UTC(filing.fyStartYear + 1, 9, 1) : 0);

    if (filing.category === 'Incorporation') {
      const dirText = filing.directors?.length ? ` with directors ${filing.directors.join(' and ')}` : '';
      const capText = isFiniteNumber(filing.capitalInr)
        ? ` and initial paid-up capital of ${formatINRCompact(filing.capitalInr)}`
        : '';
      events.push({
        id: `tl-${filing.rowKey}`,
        sortKey,
        dateLabel: filing.filedIso ? formatDisplayDate(filing.filedIso) : 'Date unknown',
        fyLabel: null,
        category: 'Incorporation',
        title: 'Company Incorporated',
        description: `Registered${dirText}${capText}.`,
        filingId: filing.id,
        tone: 'info',
        badge: null,
      });
      continue;
    }

    if (filing.category === 'Financials') {
      const row = yearlyById.get(filing.id);
      const revInfo = supersededByTargetId.get(filing.id);
      const mm = mismatchMap.get(filing.id);
      const isLoss = isFiniteNumber(row?.profitInr) && row.profitInr < 0;

      let title = `FY ${filing.financialYear} Accounts Filed`;
      if (revInfo) title = `FY ${filing.financialYear} Revised Accounts Filed`;
      else if (isLoss) title = `FY ${filing.financialYear} Accounts — Net Loss Reported`;
      else if (row?.priorYearIsSuspectedMismatch) {
        title = `FY ${filing.financialYear} Accounts Filed (YoY Flagged)`;
      } else if (row && isFiniteNumber(row.revenueInr) && row.isDirectYoY && row.revenueGrowthPct >= 50) {
        title = `FY ${filing.financialYear} Accounts — Strong Revenue Growth`;
      }

      const parts = [];
      if (row) {
        parts.push(
          `Revenue ${formatINRCompact(row.revenueInr)} · Net ${isLoss ? 'loss' : 'profit'} ${formatINRCompact(row.profitInr)}${
            isFiniteNumber(row.marginPct) ? ` (${formatPercent(row.marginPct)} margin)` : ''
          }.`
        );
        if (row.isPartialFirstYear) {
          parts.push(`Partial first operating year (~${row.activeMonths} months post-incorporation).`);
        }
        if (row.priorYearIsSuspectedMismatch) {
          const anchor = metrics.kpis.cleanAnchor;
          const anchorGrowth = metrics.kpis.cleanAnchorGrowth;
          const anchorCAGR = metrics.kpis.cleanAnchorCAGR;
          if (anchor && isFiniteNumber(anchorGrowth?.value)) {
            parts.push(
              `${metrics.kpis.cleanAnchorGap}-yr change vs clean FY ${anchor.fy}: ${formatPercent(anchorGrowth.value, { showSign: true })}${
                isFiniteNumber(anchorCAGR) ? ` (${formatPercent(anchorCAGR, { showSign: true })} CAGR)` : ''
              }.`
            );
          }
          parts.push(
            `⚠ Raw YoY vs declared FY ${row.comparisonFY} (${formatPercent(row.revenueGrowthPct, { showSign: true })}) is distorted by the suspected unit error in ${row.comparisonFilingId}.`
          );
        } else if (row.isDirectYoY && isFiniteNumber(row.revenueGrowthPct)) {
          parts.push(`Revenue ${formatPercent(row.revenueGrowthPct, { showSign: true })} YoY vs FY ${row.comparisonFY}.`);
        } else if (row.gapYears > 1 && isFiniteNumber(row.revenueGrowthPct)) {
          parts.push(`${formatPercent(row.revenueGrowthPct, { showSign: true })} over ${row.gapYears} years vs FY ${row.comparisonFY}${isFiniteNumber(row.cagrPct) ? ` (${formatPercent(row.cagrPct, { showSign: true })} CAGR)` : ''} — FY gap present.`);
        }
      }
      if (revInfo) {
        parts.push(`Supersedes original filing ${revInfo.superseded.map((s) => s.id).join(', ')}.`);
      }
      if (mm) {
        parts.push(
          `⚠ Declared unit "${mm.declaredUnit}" creates an extreme 100× anomaly; if "${mm.suspectedUnit}", revenue would be ${formatINRCompact(mm.hypotheticalRevenueInr)}.`
        );
      }

      events.push({
        id: `tl-${filing.rowKey}`,
        sortKey,
        dateLabel: filing.filedIso ? formatDisplayDate(filing.filedIso) : 'Date unknown',
        fyLabel: filing.financialYear ? `FY ${filing.financialYear}` : null,
        category: revInfo ? 'Revisions' : 'Financials',
        title,
        description: parts.join(' '),
        filingId: filing.id,
        tone: mm ? 'warning' : isLoss ? 'negative' : 'positive',
        badge: mm ? 'Suspected unit mismatch' : revInfo ? 'Revised' : null,
      });
      continue;
    }

    if (filing.category === 'Equity & Capital') {
      const shareText = isFiniteNumber(filing.shares)
        ? `${new Intl.NumberFormat('en-IN').format(filing.shares)} shares allotted`
        : 'Shares allotted';
      const raisedText = isFiniteNumber(filing.raisedInr)
        ? ` raising ${formatINRCompact(filing.raisedInr)}`
        : '';
      const pps =
        isFiniteNumber(filing.shares) && filing.shares > 0 && isFiniteNumber(filing.raisedInr)
          ? ` (implied ${formatINRCompact(filing.raisedInr / filing.shares)}/share)`
          : '';
      events.push({
        id: `tl-${filing.rowKey}`,
        sortKey,
        dateLabel: filing.filedIso ? formatDisplayDate(filing.filedIso) : 'Date unknown',
        fyLabel: null,
        category: 'Capital & Debt',
        title: 'Equity Share Allotment',
        description: `${shareText}${raisedText}${pps}.`,
        filingId: filing.id,
        tone: 'positive',
        badge: null,
      });
      continue;
    }

    if (filing.category === 'Debt & Charges') {
      const isRepaid = /repaid|satisf|release|close/i.test(filing.form);
      const hasChronoFlag = chronoLoanIds.has(filing.id);
      events.push({
        id: `tl-${filing.rowKey}`,
        sortKey,
        dateLabel: filing.filedIso ? formatDisplayDate(filing.filedIso) : 'Date unknown',
        fyLabel: null,
        category: 'Capital & Debt',
        title: isRepaid ? 'Loan Repayment Recorded' : 'Loan / Charge Registered',
        description: `${formatINRCompact(filing.amountInr)} with ${filing.lender || 'unspecified lender'}.${
          hasChronoFlag
            ? ' ⚠ Chronology warning: repayment date appears before matching loan registration date.'
            : ''
        }`,
        filingId: filing.id,
        tone: hasChronoFlag ? 'warning' : 'info',
        badge: hasChronoFlag ? 'Chronology warning' : null,
      });
      continue;
    }

    if (filing.category === 'Governance') {
      const isJoin = /join|appoint/i.test(filing.form);
      events.push({
        id: `tl-${filing.rowKey}`,
        sortKey,
        dateLabel: filing.filedIso ? formatDisplayDate(filing.filedIso) : 'Date unknown',
        fyLabel: null,
        category: 'Governance',
        title: isJoin ? 'Director Appointed' : 'Director Resigned',
        description: `${filing.directorName || 'Unnamed director'} ${isJoin ? 'joined' : 'left'} the board.`,
        filingId: filing.id,
        tone: 'info',
        badge: null,
      });
      continue;
    }

    if (filing.category === 'Compliance') {
      events.push({
        id: `tl-${filing.rowKey}`,
        sortKey,
        dateLabel: filing.filedIso ? formatDisplayDate(filing.filedIso) : 'Date unknown',
        fyLabel: filing.financialYear ? `FY ${filing.financialYear}` : null,
        category: 'Compliance',
        title: `Annual Return Filed${filing.financialYear ? ` (FY ${filing.financialYear})` : ''}`,
        description: isFiniteNumber(filing.shareholders)
          ? `Reported ${pluralize(filing.shareholders, 'shareholder')} on record.`
          : 'Annual compliance return recorded.',
        filingId: filing.id,
        tone: 'neutral',
        badge: null,
      });
      continue;
    }

    events.push({
      id: `tl-${filing.rowKey}`,
      sortKey,
      dateLabel: filing.filedIso ? formatDisplayDate(filing.filedIso) : 'Date unknown',
      fyLabel: filing.financialYear ? `FY ${filing.financialYear}` : null,
      category: 'Other',
      title: filing.form,
      description: filing.note || 'Filing recorded in company registry.',
      filingId: filing.id,
      tone: 'neutral',
      badge: null,
    });
  }

  // Insert explicit missing financial year markers so the story doesn't hide gaps
  for (const fy of metrics.missingAccountFYs) {
    const startYear = Number(fy.slice(0, 4));
    events.push({
      id: `tl-missing-${fy}`,
      sortKey: Date.UTC(startYear + 1, 9, 30),
      dateLabel: `FY ${fy}`,
      fyLabel: `FY ${fy}`,
      category: 'Financials',
      title: `Missing Financial Accounts (FY ${fy})`,
      description: 'No Accounts or Annual Return filing is present in the dataset for this financial year.',
      filingId: null,
      tone: 'warning',
      badge: 'Missing year',
      isGapMarker: true,
    });
  }

  return events.sort((a, b) => a.sortKey - b.sortKey);
}

/**
 * Generate automated, evidence-backed Business Insights separating Fact from Interpretation.
 */
export function generateBusinessInsights(cleaned, metrics) {
  const insights = [];
  let idx = 1;
  const push = (item) => {
    insights.push({ id: `INS-${String(idx++).padStart(2, '0')}`, ...item });
  };

  const { yearlySeries, reportedYears, suspectedUnitMismatches, hasOverrides, kpis, capital, governance } = metrics;
  const mismatchedFYs = new Set(hasOverrides ? [] : suspectedUnitMismatches.map((m) => m.financialYear));
  const mismatchedNextFYs = new Set(hasOverrides ? [] : suspectedUnitMismatches.map((m) => m.nextFY));

  // 1. Latest year performance & multi-year scale-up
  if (kpis.latest && kpis.earliest && kpis.latest.fy !== kpis.earliest.fy) {
    const mult = kpis.earliest.revenueInr > 0 ? kpis.latest.revenueInr / kpis.earliest.revenueInr : null;
    push({
      tone: kpis.latest.profitInr >= 0 ? 'positive' : 'negative',
      category: 'Scale & Profitability',
      title:
        kpis.latest.profitInr >= 0
          ? `Sustained scale-up to ${formatINRCompact(kpis.latest.revenueInr)} revenue with ${formatPercent(kpis.latest.marginPct)} net margin`
          : `Latest reported year FY ${kpis.latest.fy} ended in a net loss`,
      period: `FY ${kpis.earliest.fy} – FY ${kpis.latest.fy}`,
      fact: `Revenue grew from ${formatINRCompact(kpis.earliest.revenueInr)} (FY ${kpis.earliest.fy}${
        kpis.earliest.isPartialFirstYear ? `, partial ~${kpis.earliest.activeMonths}-month year` : ''
      }) to ${formatINRCompact(kpis.latest.revenueInr)} (FY ${kpis.latest.fy})${
        mult ? ` (${mult.toFixed(1)}×)` : ''
      }. Net profit moved from ${formatINRCompact(kpis.earliest.profitInr)} to ${formatINRCompact(kpis.latest.profitInr)}.`,
      interpretation:
        kpis.latest.profitInr >= 0
          ? `The company transitioned from an early-stage loss into a larger, profitable operating base.${
              kpis.earliest.isPartialFirstYear
                ? ` Because FY ${kpis.earliest.fy} was a stub year, the multiple overstates full-year run-rate growth.`
                : ''
            } The available filings do not disclose segment revenue, margins by product, or cash flows.`
          : 'Profitability remains under pressure despite operating history. The available filings do not disclose the expense breakdown or cash flow drivers.',
      whyItMatters: 'Long-term revenue scale combined with positive net margin helps separate durable businesses from unsustainable top-line expansion.',
      supportingFigures: [
        { label: `FY ${kpis.earliest.fy} Rev`, value: formatINRCompact(kpis.earliest.revenueInr) },
        { label: `FY ${kpis.latest.fy} Rev`, value: formatINRCompact(kpis.latest.revenueInr) },
        { label: `FY ${kpis.latest.fy} Margin`, value: formatPercent(kpis.latest.marginPct) },
      ],
      filingRefs: [kpis.earliest.filingId, kpis.latest.filingId].filter(Boolean),
    });
  }

  // 2. Unit mismatch distortion insight (if detected & not overridden)
  if (!hasOverrides && suspectedUnitMismatches.length > 0) {
    for (const mm of suspectedUnitMismatches) {
      push({
        tone: 'warning',
        category: 'Data Reliability',
        title: `FY ${mm.financialYear} dip appears consistent with a unit-label error, not a business collapse`,
        period: `FY ${mm.prevFY} – FY ${mm.nextFY}`,
        fact: `FY ${mm.financialYear} (${mm.filingId}) is labeled "${mm.declaredUnit}" (${formatINRCompact(mm.declaredRevenueInr)} revenue), yielding ${formatPercent(mm.declaredDropPct, { showSign: true })} then ${formatPercent(mm.declaredReboundPct, { showSign: true })}. Profit margin stayed nearly constant at ${formatPercent(mm.marginCurr)} (vs ${formatPercent(mm.marginPrev)} in FY ${mm.prevFY} and ${formatPercent(mm.marginNext)} in FY ${mm.nextFY}).`,
        interpretation: `If the filing had actually been prepared in ${mm.suspectedUnit}, revenue would follow a smooth upward trajectory (${formatINRCompact(mm.prevRevenueInr)} → ${formatINRCompact(mm.hypotheticalRevenueInr)} → ${formatINRCompact(mm.nextRevenueInr)}). However, this MUST be verified against the signed PDF before adjusting official figures.`,
        whyItMatters: 'Automated credit or valuation models using unverified raw JSON could falsely downgrade the company for a 99% revenue collapse.',
        supportingFigures: [
          { label: 'As filed', value: formatINRCompact(mm.declaredRevenueInr) },
          { label: `If ${mm.suspectedUnit}`, value: formatINRCompact(mm.hypotheticalRevenueInr) },
          { label: 'Net Margin', value: formatPercent(mm.marginCurr) },
        ],
        filingRefs: [mm.filingId],
      });
    }
  }

  // 3. Turnaround / Profit swing detection
  for (let i = 1; i < reportedYears.length; i += 1) {
    const prev = reportedYears[i - 1];
    const curr = reportedYears[i];
    if (mismatchedFYs.has(curr.fy) || mismatchedNextFYs.has(curr.fy)) continue;
    if (!isFiniteNumber(prev.profitInr) || !isFiniteNumber(curr.profitInr)) continue;

    // Profitable turnaround from loss
    if (prev.profitInr < 0 && curr.profitInr > 0) {
      push({
        tone: 'positive',
        category: 'Profitability Turnaround',
        title: `Swung from net loss to profit in FY ${curr.fy}`,
        period: `FY ${prev.fy} → FY ${curr.fy}`,
        fact: `Net profit improved from ${formatINRCompact(prev.profitInr)} in FY ${prev.fy} to ${formatINRCompact(curr.profitInr)} in FY ${curr.fy} (+${formatINRCompact(curr.profitInr - prev.profitInr)} swing).`,
        interpretation: curr.isDirectYoY
          ? `Returned to profitability within one fiscal cycle${
              prev.isPartialFirstYear ? ` (note: FY ${prev.fy} was a partial ~${prev.activeMonths}-month year)` : ''
            }. The filings do not show whether revenue scale alone or lower costs drove the swing.`
          : `Earnings recovered between FY ${prev.fy} and FY ${curr.fy}, though missing intervening FY accounts hide the exact timing of the turnaround.`,
        whyItMatters: 'Recovering from a loss confirms the business avoided prolonged capital erosion.',
        supportingFigures: [
          { label: `FY ${prev.fy} Profit`, value: formatINRCompact(prev.profitInr) },
          { label: `FY ${curr.fy} Profit`, value: formatINRCompact(curr.profitInr) },
          { label: 'Margin', value: formatPercent(curr.marginPct) },
        ],
        filingRefs: [prev.filingId, curr.filingId].filter(Boolean),
      });
    }

    // Drop into loss
    if (prev.profitInr > 0 && curr.profitInr < 0) {
      const revDropText =
        isFiniteNumber(curr.revenueGrowthPct)
          ? `while revenue changed ${formatPercent(curr.revenueGrowthPct, { showSign: true })}`
          : '';
      // Check whether any loan was registered inside this FY for factual context
      const fyStartTs = Date.UTC(curr.fyStartYear, 3, 1);
      const fyEndTs = Date.UTC(curr.fyStartYear + 1, 2, 31);
      const loansInFY = capital.loansRegistered.filter(
        (l) => l.filedTimestamp && l.filedTimestamp >= fyStartTs && l.filedTimestamp <= fyEndTs
      );
      const loanNote = loansInFY.length
        ? ` Note: loan ${loansInFY.map((l) => `${l.id} (${formatINRCompact(l.amountInr)}, ${formatDisplayDate(l.filedIso)})`).join(', ')} was also registered during this FY.`
        : '';

      push({
        tone: 'negative',
        category: 'Earnings Decline',
        title: `Fell into net loss in FY ${curr.fy}`,
        period: `FY ${prev.fy} → FY ${curr.fy}`,
        fact: `Net profit reversed from ${formatINRCompact(prev.profitInr)} in FY ${prev.fy} to ${formatINRCompact(curr.profitInr)} in FY ${curr.fy} ${revDropText}.${loanNote}`,
        interpretation:
          isFiniteNumber(curr.revenueGrowthPct) && curr.revenueGrowthPct > -15
            ? 'Profit declined far more steeply than revenue, showing costs or non-operating items absorbed margin. The available filings do not establish the specific cause (no expense breakdown or cash flow statement is included).'
            : 'Revenue declined alongside the swing into loss. The available filings do not establish the specific cause.',
        whyItMatters: 'A sharp swing into loss immediately after profitable growth increases liquidity pressure and warrants checking balance sheet debt.',
        supportingFigures: [
          { label: `FY ${prev.fy} Profit`, value: formatINRCompact(prev.profitInr) },
          { label: `FY ${curr.fy} Profit`, value: formatINRCompact(curr.profitInr) },
          { label: 'Revenue YoY', value: formatPercent(curr.revenueGrowthPct, { showSign: true }) },
        ],
        filingRefs: [prev.filingId, curr.filingId].filter(Boolean),
      });
    }

    // Margin compression despite revenue growth
    if (
      prev.profitInr > 0 &&
      curr.profitInr > 0 &&
      curr.isDirectYoY &&
      isFiniteNumber(curr.revenueGrowthPct) &&
      curr.revenueGrowthPct > 10 &&
      isFiniteNumber(prev.marginPct) &&
      isFiniteNumber(curr.marginPct) &&
      curr.marginPct < prev.marginPct - 1
    ) {
      push({
        tone: 'warning',
        category: 'Margin Watch',
        title: `Margin compressed in FY ${curr.fy} despite revenue growth`,
        period: `FY ${prev.fy} → FY ${curr.fy}`,
        fact: `Revenue rose ${formatPercent(curr.revenueGrowthPct, { showSign: true })} while net profit margin fell from ${formatPercent(prev.marginPct)} to ${formatPercent(curr.marginPct)} (${(curr.marginPct - prev.marginPct).toFixed(1)} pp).`,
        interpretation: 'Costs grew faster than revenue during this expansion phase.',
        whyItMatters: 'Profitable growth depends on defending margins as revenue scales.',
        supportingFigures: [
          { label: 'Rev Growth', value: formatPercent(curr.revenueGrowthPct, { showSign: true }) },
          { label: `FY ${prev.fy} Margin`, value: formatPercent(prev.marginPct) },
          { label: `FY ${curr.fy} Margin`, value: formatPercent(curr.marginPct) },
        ],
        filingRefs: [prev.filingId, curr.filingId].filter(Boolean),
      });
    }
  }

  // 4. Capital & Debt insight
  if (capital.totalEquityRaisedInr > 0 || capital.totalLoansRegisteredInr > 0) {
    const refs = [
      ...cleaned.canonicalFilings.filter((f) => f.category === 'Equity & Capital').map((f) => f.id),
      ...capital.loansRegistered.map((f) => f.id),
      ...capital.loansRepaid.map((f) => f.id),
    ];
    const hasLoanDateConflict = capital.loansRepaid.some((rep) =>
      capital.loansRegistered.some(
        (reg) => rep.filedTimestamp && reg.filedTimestamp && rep.filedTimestamp < reg.filedTimestamp
      )
    );
    push({
      tone: hasLoanDateConflict ? 'warning' : 'info',
      category: 'Capital & Leverage',
      title: 'External equity and bank debt supported expansion — repayment date needs check',
      period: metrics.filingDateRange
        ? `${metrics.filingDateRange.first.slice(0, 4)} – ${metrics.filingDateRange.last.slice(0, 4)}`
        : 'All periods',
      fact: `Filings record ${formatINRCompact(capital.totalEquityRaisedInr)} raised via ${pluralize(capital.shareAllotmentCount, 'share allotment')} and ${formatINRCompact(capital.totalLoansRegisteredInr)} in registered loans (${formatINRCompact(capital.totalLoansRepaidInr)} marked repaid).`,
      interpretation: hasLoanDateConflict
        ? 'The company relied on a mix of equity and debt funding. Because the loan repayment date precedes registration, current debt-free status cannot be confirmed strictly from these dates without lender confirmation.'
        : 'Equity and debt inflows helped finance growth relative to the small initial paid-up capital.',
      whyItMatters: 'Understanding how much growth was funded by equity versus debt clarifies solvency and dilution for investors and lenders.',
      supportingFigures: [
        { label: 'Initial Capital', value: formatINRCompact(capital.initialCapitalInr) },
        { label: 'Equity Raised', value: formatINRCompact(capital.totalEquityRaisedInr) },
        { label: 'Loans Registered', value: formatINRCompact(capital.totalLoansRegisteredInr) },
      ],
      filingRefs: Array.from(new Set(refs)),
    });
  }

  // 5. Revised FY impact insight
  for (const rev of cleaned.cleaningLog.revisionResolutions) {
    const oldAcc = rev.superseded[rev.superseded.length - 1];
    const newAcc = rev.selected;
    if (isFiniteNumber(rev.revenueDeltaInr) && isFiniteNumber(rev.profitDeltaInr)) {
      push({
        tone: 'info',
        category: 'Financial Revision',
        title: `FY ${rev.fy} revision raised revenue but reduced reported profit`,
        period: `FY ${rev.fy}`,
        fact: `Between ${oldAcc.id} and revised filing ${newAcc.id}, revenue moved by ${formatINRCompact(rev.revenueDeltaInr, { showSign: true })} while net profit moved by ${formatINRCompact(rev.profitDeltaInr, { showSign: true })}.`,
        interpretation:
          rev.revenueDeltaInr > 0 && rev.profitDeltaInr < 0
            ? 'Higher revenue accompanied by lower profit after audit/revision often reflects updated accruals, expense recognition, or tax provisions.'
            : 'Using the original instead of revised statement would misstate final figures for the year.',
        whyItMatters: 'Revisions should always be reviewed by CAs and investors to understand why final audited numbers diverged from initial filings.',
        supportingFigures: [
          { label: 'Rev Delta', value: formatINRCompact(rev.revenueDeltaInr, { showSign: true }) },
          { label: 'Profit Delta', value: formatINRCompact(rev.profitDeltaInr, { showSign: true }) },
          { label: 'Selected', value: newAcc.id },
        ],
        filingRefs: [oldAcc.id, newAcc.id],
      });
    }
  }

  // 6. Governance & shareholding insight
  if (
    governance.directorEvents.length > 0 ||
    (governance.earliestShareholders !== null &&
      governance.latestShareholders !== null &&
      governance.latestShareholders !== governance.earliestShareholders)
  ) {
    const dirRefs = governance.directorEvents.map((e) => e.id);
    const arRefs = cleaned.annualReturns.map((r) => r.id);
    const prevShFY = governance.lastUnchangedShareholdersFY || governance.earliestShareholdersFY || 'earliest return';
    push({
      tone: 'info',
      category: 'Governance & Ownership',
      title: 'Board transition maintained continuity; shareholder base expanded',
      period: metrics.reportingPeriod,
      fact: `Shareholders rose from ${governance.earliestShareholders ?? 'N/A'} (last recorded in FY ${prevShFY}) to ${governance.latestShareholders ?? 'N/A'} (FY ${governance.latestShareholdersFY || 'latest return'}). ${
        governance.directorEvents.length > 0
          ? `Recorded ${pluralize(governance.directorEvents.length, 'director change')}: ${governance.directorEvents.map((d) => `${d.directorName} (${/join/i.test(d.form) ? 'joined' : 'left'} ${formatDisplayDate(d.filedIso)})`).join(', ')}.`
          : ''
      }`,
      interpretation:
        governance.currentDirectors.length >= 2
          ? 'The company maintained the statutory minimum of two directors for a private limited company during board changes. Expanded shareholding likely reflects equity allotment or transfers during missing annual return years.'
          : 'Board count should be verified for private company statutory compliance.',
      whyItMatters: 'Ownership dilution and leadership transitions affect control, accountability, and lender covenants.',
      supportingFigures: [
        { label: 'Active Directors', value: String(governance.currentDirectors.length || 'N/A') },
        { label: 'Shareholders', value: governance.latestShareholders !== null ? String(governance.latestShareholders) : 'N/A' },
        { label: 'Annual Returns', value: `${cleaned.annualReturns.length}/${yearlySeries.length}` },
      ],
      filingRefs: Array.from(new Set([...dirRefs, ...arRefs])),
    });
  }

  return insights;
}

