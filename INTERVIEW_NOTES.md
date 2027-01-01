# INTERVIEW_NOTES — FileSure Company Story Intelligence

Factual engineering notes to help explain how this application works, the real bugs caught during development, and trade-offs made within a 3-hour scope.

---

## 1. What the Application Does
Converts raw MCA-style company filings JSON (`filings.json`) into a single-page financial briefing for CAs, lawyers, investors, and business owners — covering year-by-year history, revenue/profit trends, automated business insights, data quality anomalies, a searchable audit table, and full processing transparency. It runs 100% client-side with zero backend or authentication.

## 2. How Input Data Flows Through the System
1. **Input**: Default dataset imported from `src/data/filings.json` (an unmodified copy of root `filings.json`), or a custom JSON uploaded/pasted via the Load JSON modal.
2. **`parseRawInput()`** (`src/utils/dataCleaning.js`): Safely parses JSON strings, validates schema (`filings` array), and handles empty or malformed inputs without throwing.
3. **`cleanFilingsDataset()`**: Normalizes dates (`ISO` and `DD/MM/YYYY`), categorizes form types, converts declared financial units to base INR, detects exact/semantic duplicates vs conflicting IDs, and resolves revised financial statements while keeping every raw row.
4. **`computeFinancialMetrics()`** (`src/utils/financialMetrics.js`): Builds a contiguous FY spine (missing years stored as `null`, never `0`), computes safe YoY growth, multi-year CAGR, net profit margins, partial first-year detection, director roster, and suspected unit-scale mismatches.
5. **`detectAnomalies()`** (`src/utils/anomalyDetection.js`): Emits structured anomalies (`critical`, `warning`, `informational`, `resolved`/`unresolved`) with exact evidence and filing references.
6. **`storyGenerator.js`**: Produces the one-minute executive brief, chronological timeline (including gap markers), and Fact-vs-Interpretation insights.
7. **React UI Components**: Pure presentation layer receiving the structured report object from `analyzeFilings()` (`src/utils/pipeline.js`).

## 3. Why This Architecture Was Chosen
- **No backend / database**: The dataset is small, static JSON. A pure Vite + React SPA keeps deployment instant (Vercel or GitHub Pages) and avoids unnecessary infrastructure.
- **Separation of logic and UI**: Every financial calculation, deduplication rule, and anomaly rule lives in plain JS modules under `src/utils/`, making them directly unit-testable in Node via Vitest without mocking React DOM.
- **Zero-destruction auditability**: Raw filing objects are preserved verbatim on every row (`rec.raw`), so any analyst can inspect the original filing right below the normalized values.

## 4. How Duplicate Records Are Handled
- Filings sharing the same `id` are compared using a normalized semantic signature (ignoring date format style such as `29/10/2019` vs `2019-10-29`).
- **Identical content (`S1081`)**: Keeps the ISO-dated copy as canonical and marks the second copy `recordStatus: 'duplicate'` (excluded from metrics, preserved in Filing History).
- **Conflicting content under same ID**: Never auto-merged or dropped — flagged as a `critical` unresolved `Conflicting Filing ID` anomaly.
- **Identical content under different IDs**: Retained and flagged for manual confirmation.

## 5. How Revised Financial Accounts Are Handled
- Canonical `Accounts` filings are grouped by `financial_year`.
- When multiple filings share an FY (e.g., `S1166` and `S1171` for FY `2021-22`), the pipeline checks explicit revision markers (`note: "Revised"`, `revised: true`) and distinct filing timestamps.
- Clearly superseded filings are marked `superseded` (`supersededBy: 'S1171'`) so they are never double-counted as separate financial years.
- Ambiguous duplicates (same date, no revision marker) remain flagged as `critical` `Ambiguous Accounts`.

## 6. How Mixed Financial Units Are Normalized
- `rupees × 1`, `thousands × 1,000`, `lakhs × 100,000`, `crores × 10,000,000`.
- Unsupported/missing units return `null` (never coerced to `0` or guessed).
- Rounding uses `Math.round(num * multiplier * 100) / 100` to prevent floating-point drift (e.g., `96.4 * 1e5`).
- Suspected unit-label mismatches (`S1239` declared in `lakhs` vs probable `crores`) are **never silently rewritten**; users can opt into a clearly labeled hypothetical Sensitivity Toggle to preview the alternative.

## 7. How Financial Metrics Are Calculated
- **Revenue Growth (%)**: `(Current − Previous) ÷ Previous × 100`. Returns `null` (`N/A` + reason) if either value is missing, previous is `0`, or previous is negative.
- **Multi-year CAGR**: `(End ÷ Start)^(1 / gapYears) − 1` when intervening financial years are missing (e.g., FY `2019-20` → FY `2021-22`).
- **Net Profit Margin (%)**: `Net Profit ÷ Revenue × 100`. Scale-invariant under unit conversion (which is why `S1239` keeps ~`8.64%` margin even under a suspected 100× unit error).
- **Partial First Year**: Checks incorporation date against FY start (`1 Apr`). Since Tarangini was incorporated on `11 Jul 2016`, FY `2016-17` is flagged as ~`8.7 months`.

## 8. How Anomalies Are Detected
All rules are programmatic (zero hardcoded filing IDs):
- Malformed non-object records
- Duplicate filing IDs & mixed date formats (`S1081`)
- Conflicting duplicate IDs / duplicate content with different IDs
- Invalid calendar dates (`2021-02-30`, etc.)
- Revised accounts (`S1166` → `S1171`) & ambiguous multi-filing FYs
- Impossible loan chronology (`S1190` repaid `204 days` before `S1102` registered, plus ID-order clue)
- Suspected 100× unit mismatch (`S1239`: >95% drop followed by >20× rebound where alternate unit aligns neighbor growth)
- Mixed units across Accounts (`rupees`, `lakhs`, `crores`)
- Missing/invalid financial values or unknown units
- Missing FY accounts (`2020-21`) and absent annual returns (`6 of 9 FYs`)
- Later-than-usual filing timing (`S1129`, `287 days` post FY end; COVID-19 extension noted)
- Rapid YoY jumps (`FY 2017-18`, `FY 2018-19`, noting partial FY `2016-17` base)

## 9. How the Company Story Is Generated
- Executive brief summarizes incorporation, latest revenue/profit/margin, multi-year scale, loss history, capital/board facts, and open data verification items.
- Timeline merges all canonical filings sorted by normalized ISO date, plus explicit gap markers for missing financial years.
- Business insights strictly split **Fact** (exact verified figures) from **Interpretation** (bounded analytical takeaway explicitly stating what the filings do *not* establish).

## 10. What Edge Cases Were Tested
Automated Vitest suite (`src/__tests__/dataPipeline.test.js`):
- Unit conversions (`rupees`, `thousands`, `lakhs`, `crores`, negative, null, unknown units)
- Indian currency formatting (`en-IN` commas, Lakhs, Crores, exact `₹` under ₹1L, `N/A` for `NaN`/`null`)
- Date parsing (`ISO`, `DD/MM/YYYY`, invalid calendar dates like `2021-02-30`)
- Zero revenue, negative previous base, negative profit, missing profit
- Real dataset end-to-end checks (`S1081`, `S1171`/`S1166`, FY `2020-21`, `S1190`/`S1102`, `S1239`, sensitivity toggle, board reconstruction, partial FY `2016-17`, `S1266` timeline caution, `FY 2019-20` insight)
- Empty JSON, malformed JSON, corrupt entries in `filings[]`, conflicting duplicate IDs, ambiguous same-date FY filings, and 1,200-filing performance stress test.

## 11. Actual Bugs / Issues Caught During Audit & How They Were Fixed
These are real bugs discovered by inspecting generated output and code during the strict self-audit (not invented):
1. **Recharts 0-width `ReferenceArea` bug**: In `RevenueChart.jsx`, `ProfitChart.jsx`, and `MarginChart.jsx`, `<ReferenceArea x1="FY21" x2="FY21" />` collapses to zero width on a categorical `XAxis` in Recharts 2.x, making the missing FY `2020-21` marker effectively invisible. **Fix**: Replaced with a dashed amber `<ReferenceLine x="FY21" label="No filing" />` and formatted missing X-axis ticks as `FY21*`.
2. **Uncritical `+12,522% YoY` label on `S1266` timeline entry**: Even though the KPI card correctly switched to the clean 2-year anchor (`FY 2022-23 → FY 2024-25`), the `S1266` Timeline item still titled itself *"Strong Revenue Growth"* with *"+12,522% YoY vs FY 2023-24"*. **Fix**: Added `priorYearIsSuspectedMismatch` on each yearly row so Timeline and RevenueChart tooltips clearly show the clean 2-year anchor and flag the distorted raw YoY.
3. **Missing partial-year & `S1102` context in financial story**: FY `2016-17` started in July 2016 (~8.7 months), which inflated FY `2017-18`'s `+423.9%` growth, and `ANM-07` cited `2016-17` instead of `2017-18` as the last return with 2 shareholders. **Fix**: Dynamically computed `isPartialFirstYear`/`activeMonths` and `lastUnchangedShareholdersFY`, and updated `INS-04` (FY `2019-20` loss) to cite `S1102` registered in that FY while stating plainly that filings do not establish the loss cause.
4. **Package install / Vite build issues**: Initial `package.json` specified a non-existent `@types/react-dom@^18.3.18` (removed since project is plain JS), and `manualChunks` in `vite.config.js` produced an empty `react` chunk warning (removed `react` entry so chunks build cleanly).
5. **Minor UX gaps caught**: Amounts under ₹1L displayed as `₹77.0 K` instead of Indian exact `₹77,000`; `DataQualityPanel`'s audit table had no indicator when sensitivity mode was active; `DataLoaderModal` lacked `Escape` key closing; `AnomalyReport` lacked Expand/Collapse all; and root lacked `.gitignore`. All fixed.

## 12. Remaining Limitations
- No full balance sheet, P&L expense breakdown, or cash flow statement is present in `filings.json`.
- `S1239` unit mismatch and `S1190` loan repayment date conflict cannot be definitively corrected without signed MCA PDF filings (AOC-4 / CHG-4).
- Live Chrome visual inspection via automated browser tools could not connect in this environment (`DevToolsActivePort` not enabled); manual visual review on desktop and mobile is still required before final submission.
- Very large datasets (>50,000 filings) would benefit from a Web Worker and virtualized table rendering.

## 13. What I Would Improve With More Time
- Add PDF/CSV export for CA review packs.
- Add multi-company comparison mode (side-by-side loading of two MCA JSONs).
- Add Playwright visual regression tests across `1440px`, `1024px`, `768px`, `390px`, and `360px` viewports.
- Support full XBRL/AOC-4 balance sheet parsing (debt-to-equity, working capital, ROE, cash conversion).

