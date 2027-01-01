# FileSure — Company Story Intelligence

An editorial, responsive financial intelligence web application that transforms raw Indian MCA-style company filings (`filings.json`) into a clear, trustworthy business story — complete with automated financial analysis, anomaly detection, interactive charts, and full audit transparency.

Built for the **FileSure (filesure.in)** take-home assignment.

---

## Assignment Requirements Covered

- Explains what happened to the company year by year via a dynamic chronological **Business Story Timeline**.
- Shows how revenue, net profit, and net profit margin changed across financial years with gap-aware interactive **Recharts** visualizations.
- Automatically surfaces hidden data problems, chronology conflicts, duplicate IDs, revised accounts, mixed units, and suspected unit errors.
- Explains **exactly how every data quality problem was handled** (preserving raw records for auditability).
- Works cleanly across **desktop, tablet, and mobile** viewports without horizontal page scrolling.
- Gracefully handles **empty JSON, malformed JSON, missing values, duplicates, revised accounts, invalid dates, conflicting IDs, and large datasets** (tested with 1,200+ filings).
- Never fabricates company details, financial values, dates, or events.

---

## Features

1. **Company Header & One-Minute Executive Brief** — Displays actual company metadata from the JSON (name, incorporation date, canonical vs raw filing count, reporting period, directors reconstructed from filings), health status badge, and a concise auto-generated summary.
2. **Interactive Unit Sensitivity Toggle** — When a likely unit-label error is detected (e.g., `S1239` declared in `lakhs` vs probable `crores`), analysts default strictly to **As-Filed Declared Units** and may optionally toggle a clearly labeled **hypothetical preview** without ever altering source data.
3. **Financial Snapshot (KPI Cards)** — Latest reported revenue, net profit/loss, revenue growth (with explicit multi-year CAGR handling when a prior year is missing or flagged), net profit margin, and capital/ownership indicators (or balance sheet indicators when present in extended schemas).
4. **Interactive Financial Charts (Recharts)**
   - **Revenue Trend** (missing years rendered as explicit dashed gap bands — never `₹0`; flagged unit mismatch highlighted in amber).
   - **Revenue vs Net Profit** (zero baseline separating losses in crimson from profits in forest green).
   - **Net Profit Margin (%)** (line breaks visibly across missing years via `connectNulls={false}`).
   - **Capital Events & Annual Filing Coverage** (paid-up capital, equity raised, debt registered/repaid, plus year-by-year Accounts/Return coverage matrix).
5. **Business Insights Engine** — Auto-generated insight cards separating **Fact** from **Interpretation**, explaining why each point matters, showing supporting figures, and linking directly to source filing IDs.
6. **Business Story Timeline** — Filterable chronological timeline combining incorporation, board changes, equity allotments, loans, revised accounts, annual returns, and explicit missing-year markers.
7. **Data Quality & Anomaly Report** — Expandable, filterable report (by severity and resolved/unresolved status) detailing what was detected, why it matters, how it was handled, side-by-side evidence, and clickable filing references.
8. **Searchable & Paginated Filing History** — Search by ID, form, FY, director, lender, or note; filter by category and year; toggle visibility of duplicate/superseded audit rows; expand any row to inspect normalized fields alongside the unmodified raw JSON.
9. **Data Processing Transparency** — Documents cleaning rules, unit normalization audit table (every FY's original value/unit converted to INR), key assumptions, and unresolved items.
10. **Custom JSON Loader (Client-Side QA Demo)** — Upload any `.json` file, paste raw JSON, or load built-in presets (Empty dataset, Malformed JSON, 1,200-filing stress test), plus **Export Cleaned Summary (JSON)**.

---

## Tech Stack

- **React 18** + **Vite 6** (JavaScript, no unnecessary backend or database)
- **Tailwind CSS 3.4** (editorial warm off-white `#F8F7F4` canvas, deep navy `#14213D` ink, Newsreader serif headings + Inter tabular figures)
- **Recharts 2.15** (interactive responsive visualizations)
- **Lucide React** (clean, restrained line icons)
- **Vitest 2.1** (automated unit and pipeline tests)

---

## Architecture & Folder Structure

All business logic is cleanly separated from React UI components.

```text
FileSure/
├── filings.json                     # Original unmodified source dataset
├── index.html                       # Entry HTML with fonts & metadata
├── package.json
├── vite.config.js                   # Relative base ('./') for Vercel & GitHub Pages
├── vercel.json                      # Vercel SPA deployment configuration
├── tailwind.config.js
├── postcss.config.js
└── src/
    ├── main.jsx
    ├── index.css
    ├── App.jsx                      # State orchestration & sensitivity view toggle
    ├── data/
    │   └── filings.json             # Bundled read-only copy of original filings.json
    ├── utils/
    │   ├── formatters.js            # Indian ₹, Lakhs, Crores, en-IN commas, dates, FY helpers
    │   ├── dataCleaning.js          # JSON validation, date parsing, unit normalization, dedupe, revisions
    │   ├── financialMetrics.js      # Contiguous FY spine, YoY, CAGR, margins, suspected unit error detector
    │   ├── anomalyDetection.js      # Automated anomaly rules (duplicates, chronology, units, gaps, swings)
    │   ├── storyGenerator.js        # Executive brief, chronological timeline, fact-vs-interpretation insights
    │   ├── pipeline.js              # Safe top-level orchestrator analyzeFilings()
    │   └── sampleDatasets.js        # Client-side QA presets (empty, invalid, 1,200-row stress test)
    ├── components/
    │   ├── NavBar.jsx
    │   ├── CompanyHeader.jsx
    │   ├── FinancialOverview.jsx
    │   ├── ChartsSection.jsx
    │   ├── RevenueChart.jsx
    │   ├── ProfitChart.jsx
    │   ├── MarginChart.jsx
    │   ├── FilingCoverageChart.jsx
    │   ├── BusinessInsights.jsx
    │   ├── CompanyTimeline.jsx
    │   ├── AnomalyReport.jsx
    │   ├── FilingHistory.jsx
    │   ├── DataQualityPanel.jsx
    │   ├── DataLoaderModal.jsx
    │   ├── EmptyState.jsx
    │   └── ErrorState.jsx
    └── __tests__/
        └── dataPipeline.test.js     # Automated Vitest test suite (25 tests)
```

---

## Data Cleaning Decisions (Actual `filings.json` Audit)

The default dataset (`Tarangini Packaging Private Limited`, note: *"This company and every figure are made up."*) contains **19 raw filing entries**, cleaned into **17 canonical records** plus **1 duplicate** and **1 superseded revision**:

| Issue Found | Filing(s) | Severity | Status | How Handled |
|---|---|---|---|---|
| **Impossible loan chronology** | `S1190` vs `S1102` | Critical | Unresolved | `S1190` (`Loan repaid`, filed `2019-06-30`) is dated 204 days **before** matching `S1102` (`Loan registered`, filed `2020-01-20`) for Sample Bank (₹1.20 Cr). Higher ID suggests a later filing with a date typo. Original dates are preserved untouched — flagged, never guessed. |
| **Suspected 100× unit mismatch** | `S1239` (FY 2023-24) | Critical | Unresolved | Declared as `lakhs` (`8.91` rev / `0.77` profit = ₹8.91 L / ₹0.77 L), causing an apparent `-98.6%` drop from FY 2022-23 (₹6.38 Cr) followed by a `+12,522%` rebound into FY 2024-25 (₹11.25 Cr), while net margin stays flat at `8.64%`. Default view strictly honors declared `lakhs`; an explicit opt-in **Sensitivity Toggle** previews hypothetical `crores` (₹8.91 Cr, `+39.7%` / `+26.2%` YoY). |
| **Duplicate filing ID & mixed date format** | `S1081` (FY 2018-19) | Warning | Resolved | Appears twice with identical financial figures, once as `"29/10/2019"` (DD/MM/YYYY) and once as `"2019-10-29"` (ISO). Both parse to `2019-10-29`. Kept ISO copy as canonical; preserved duplicate copy in Filing History audit trail. |
| **Mixed financial units** | All Accounts | Warning | Resolved | Statements switch between `rupees` (`2016-17`), `lakhs` (`2017-18`–`2019-20`, `2021-22`, `2023-24`, `2024-25`), and `crores` (`2022-23`). Normalized to base INR (`×1`, `×10³`, `×10⁵`, `×10⁷`) with exact originals preserved. |
| **Missing financial year** | FY `2020-21` | Warning | Unresolved | No Accounts filing exists for FY `2020-21`. Left as `null` (never coerced to `₹0`), plotted as an explicit gap band with broken margin line, and FY `2021-22` change is labeled as a **2-year change / CAGR** instead of 1-year YoY. |
| **Revised financial statement** | `S1166` → `S1171` (FY 2021-22) | Info | Resolved | `S1171` (filed `2022-12-15`, noted `"Revised"`) supersedes `S1166` (filed `2022-10-27`). Revenue revised `+₹10.00 L`, profit revised `-₹1.70 L`. Only `S1171` enters charts/KPIs; `S1166` preserved as superseded. |
| **Absent annual returns** | 6 of 9 FYs | Info | Unresolved | Annual returns are present only for FY `2016-17`, `2017-18`, and `2022-23` (shareholders grew `2 → 5`). Absent years are tracked in the coverage strip without assuming statutory non-filing. |
| **Later-than-usual filing** | `S1129` (FY 2019-20) | Info | Resolved | Filed `2021-01-12` (287 days after FY end; MCA granted COVID-19 extensions in India for FY 2019-20). |
| **Rapid YoY expansion** | `S1042`, `S1081` | Info | Resolved | FY 2017-18 (`+423.9%` YoY) and FY 2018-19 (`+122.7%` YoY) from an early-stage low base. |

---

## Financial Calculations

- **Unit Normalization**: `rupees × 1`, `thousands × 1,000`, `lakhs × 100,000`, `crores × 10,000,000`.
- **Revenue Growth (%)**: `(Current Revenue − Previous Revenue) ÷ Previous Revenue × 100`. Returns `N/A` with explanation if previous value is missing, `0`, or negative.
- **Multi-Year CAGR (%)**: `(End ÷ Start)^(1 / gapYears) − 1` when reporting years span a missing financial year (e.g., FY 2019-20 → FY 2021-22).
- **Net Profit Margin (%)**: `Net Profit ÷ Revenue × 100`. Returns `N/A` if revenue is missing, `0`, or negative. Scale-invariant across unit conversions.

---

## Running Locally

```bash
# 1. Install dependencies
npm install

# 2. Start development server
npm run dev

# 3. Run automated tests
npm test

# 4. Build for production
npm run build

# 5. Preview production build
npm run preview
```

---

## Testing Strategy

Automated Vitest suite in `src/__tests__/dataPipeline.test.js` covers:
- Unit conversions (`rupees`, `thousands`, `lakhs`, `crores`, negative values, null/unknown safety)
- Indian currency formatting (`₹`, Lakhs, Crores, `en-IN` commas, `N/A` for `NaN`/`null`)
- Date parsing (`ISO` vs `DD/MM/YYYY`, invalid calendar dates like `2021-02-30`)
- Revenue growth & profit margin edge cases (zero revenue, negative base, negative profit, nulls)
- End-to-end assertions against the real `filings.json` (`S1081` dedupe, `S1171` revision, FY `2020-21` gap, `S1190`/`S1102` chronology conflict, `S1239` suspected unit mismatch + sensitivity toggle, director roster reconstruction)
- Empty JSON, malformed JSON, corrupt entries inside `filings[]`, conflicting duplicate IDs, and 1,200-filing performance test.

---

## Deployment Preparation

- `vite.config.js` sets `base: './'` so assets resolve cleanly on both root domains (**Vercel / Netlify**) and subpaths (**GitHub Pages**).
- `vercel.json` is preconfigured (`npm run build` → `dist/`).
- The default dataset is imported directly from `src/data/filings.json` (zero runtime fetch failures, zero CORS or subpath issues).
- No environment variables, API keys, authentication, or backend infrastructure are required.

To deploy to Vercel: push this folder to GitHub and import it in Vercel (or run `npx vercel --prod`).
*(Note: This project has been prepared for deployment; it has not been deployed to a public URL yet.)*

---

## Known Limitations

- The input dataset does not include full balance sheet line items (assets, liabilities, cash flows, working capital, or debt schedules); the UI shows capital/ownership indicators instead and never estimates missing balance sheet values.
- The suspected unit mismatch (`S1239`) and loan date conflict (`S1190`) cannot be conclusively resolved without access to signed MCA PDFs (AOC-4 / CHG-4).
- Director roster reconstruction assumes no undocumented director changes occurred outside the provided filings.
- All analysis runs client-side in the browser; extremely large datasets (>50,000 filings) would benefit from a web worker and virtualized table rendering.

---

## AI Tools Used

Built with AI engineering assistance (Antigravity / Google DeepMind) to structure the modular data-cleaning pipeline, automated anomaly detection, editorial UI layout, and Vitest suite. Every financial rule, unit conversion, and anomaly assertion was verified against the actual `filings.json` dataset and automated tests.

