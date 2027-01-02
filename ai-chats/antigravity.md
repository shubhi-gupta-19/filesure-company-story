# PROJECT: FileSure – Company Story Intelligence

You are a senior full-stack engineer, data analyst, UI/UX designer, and QA engineer.

I am completing a take-home assignment for FileSure (filesure.in). Your job is to build a complete, production-quality, responsive web application that converts raw Indian company MCA-style filings into an understandable business story.

IMPORTANT:
Do not just give me instructions, code snippets, or a plan. Work directly inside the current project workspace. Create and edit files, install dependencies, run the application, test it, fix errors, and complete the project.

I want a fully functional application that is ready for public deployment and interview demonstration.

## 1. UNDERSTAND THE TASK

The application must turn a fictional Indian company's filings into a business story that a CA, lawyer, investor, or business owner can understand within one minute.

The page must:
Show what happened to the company year by year.
Show how revenue and profit changed.
Identify problems and anomalies hidden in the filings.
Explain how data quality problems were handled.
Work perfectly on both desktop and mobile.
Handle empty, invalid, missing, duplicated, and very large input data.
Present reliable insights based on actual data, never fabricated information.

## 2. FIRST INSPECT THE PROJECT AND DATA

Before coding:
Inspect the existing project directory.
Locate the provided filings.json file.
Read the actual JSON structure and understand all filing types.
Identify financial accounts, annual returns, director changes, loan filings, incorporation details, share allotments, and other available records.
Inspect every financial account and relevant filing.
Detect duplicate records, revised filings, missing years, mixed financial units, invalid values, unusual dates, and suspicious financial changes.
Do not assume a schema without checking the real data.
Do not fabricate company details, revenue, profit, dates, or events.
Do not silently discard suspicious records.

Create a documented data cleaning strategy based on the actual dataset.

## 3. TECH STACK

Use:
React
Vite
JavaScript
Tailwind CSS
Recharts
Lucide React

Use a lightweight frontend architecture.

Do not create a backend, database, authentication system, or unnecessary infrastructure unless genuinely required.

Keep the application easy to understand and maintain.

## 4. DESIGN AND USER EXPERIENCE

Design the application like a premium financial intelligence SaaS product.

Visual direction:
Minimal, sophisticated, editorial financial dashboard.
Off-white or very light neutral background.
Deep navy or charcoal typography.
Muted forest green for positive trends.
Red for losses and negative changes.
Amber for warnings and anomalies.
Generous whitespace.
Strong typography hierarchy.
Consistent spacing and alignment.
Subtle borders and shadows.
Beautiful charts.
Smooth but restrained transitions.
No excessive gradients.
No unnecessary animations.
No generic template appearance.
No cluttered dashboard.
Avoid excessive rounded cards and oversized icons.

The UI should feel like a real financial product built for Indian professionals.

Use Indian financial formatting where appropriate:
₹
Lakhs
Crores
Indian comma separators

The interface should be immediately understandable without instructions.

## 5. PAGE STRUCTURE

Build the following sections.

### A. Company Header

Display:
Actual company name from the JSON.
Company identification information if available.
Incorporation date.
Company status if available.
Industry or activity if available.
Number of filings.
Financial reporting period.
A concise company health summary.

Do not invent unavailable details.

### B. Financial Overview

Create KPI cards showing:
Latest reported revenue.
Latest net profit or loss.
Revenue growth compared with previous reported year.
Profit margin.
Latest available balance sheet indicators if present.

Each metric must:
Use actual data.
Display the relevant financial year.
Show the calculation or comparison basis.
Handle missing values.
Handle negative values.
Avoid NaN, Infinity, and incorrect zero defaults.

### C. Revenue and Profit Charts

Create beautiful interactive Recharts visualizations.

Include:
Revenue trend across financial years.
Revenue versus net profit comparison.
Profit margin trend.
Optional additional chart if the data supports a meaningful financial metric.

Requirements:
Tooltips.
Legends.
Readable axis labels.
Responsive layout.
Correct financial units.
Missing years should not be treated as zero.
Do not draw misleading continuous lines across missing periods without making the gap clear.

### D. Business Story Timeline

Generate a chronological timeline of significant company events using actual filing data.

Include relevant events such as:
Incorporation.
Director appointments and resignations.
Financial milestones.
Revenue growth or decline.
Profit or loss changes.
Share allotments.
Loan registrations and satisfactions.
Annual returns.
Revised financial statements.
Other significant events supported by the data.

Each event should contain:
Date or financial year.
Event title.
Short explanation.
Source filing identifier or reference.
Event category.

Generate the timeline dynamically.

Do not hardcode fictional events.

### E. Business Insights

Create an automatically generated insight engine based on financial calculations.

Examples:
Revenue increased significantly.
Revenue declined.
Profitability improved.
Profit margin decreased despite revenue growth.
Company reported a loss.
Revenue grew but operating or net profit did not keep pace.
Significant changes in debt or liabilities.
Financial performance changed sharply between years.

Each insight must:
Explain what happened.
Identify the relevant period.
Explain why it matters.
Show supporting figures.
Link to or reference the supporting filing.
Clearly distinguish fact from interpretation.

Avoid unsupported claims about company risk, fraud, or future performance.

### F. Data Quality and Anomaly Report

This section is extremely important.

Automatically detect and report:
Exact duplicate filings.
Duplicate filing IDs.
Revised filings.
Conflicting financial accounts.
Mixed financial units.
Missing financial years.
Missing financial values.
Invalid dates.
Suspicious filing chronology.
Unusually large financial changes.
Inconsistent values.
Other anomalies identified in the actual dataset.

For every anomaly show:
Severity: informational, warning, or critical.
Category.
What was detected.
Why it matters.
How the application handled it.
Whether the problem was resolved or remains unresolved.
Relevant filing reference.

Create an expandable anomaly details panel.

Do not label a suspicious record as fraudulent without evidence.

### G. Filing History

Create a searchable, filterable filing history.

Display:
Filing ID.
Form type.
Filing date.
Financial year where applicable.
Description.
Category.
Revision status.
Data quality status.

Add:
Search.
Filing category filters.
Year filters.
Expandable filing details.
Pagination or efficient rendering for large datasets.

### H. Data Processing Transparency

Add a section explaining:
How duplicate records were identified.
How revised filings were handled.
How financial units were normalized.
How missing financial years were handled.
How invalid or ambiguous records were treated.
Which assumptions were made.
Which anomalies remain unresolved.

Preserve the original raw records for auditability.

Do not modify the source JSON destructively.

## 6. DATA PROCESSING AND FINANCIAL LOGIC

Create a separate data processing layer.

Suggested modules:
src/utils/dataCleaning.js
src/utils/financialMetrics.js
src/utils/anomalyDetection.js
src/utils/storyGenerator.js

Requirements:

### Duplicate Handling
Identify exact duplicate records.
Identify records with repeated filing IDs.
Distinguish duplicates from legitimate amendments or revisions.
Preserve original data and record cleaning decisions.

### Revised Financial Statements
Identify multiple filings for the same financial year.
Determine whether they are original and revised accounts.
Prefer the latest valid revised filing when evidence supports it.
Avoid counting both original and revised statements as separate financial years.
Record the selection decision.
If revision status or chronology is ambiguous, report it instead of guessing.

### Financial Unit Normalization
Inspect the actual dataset's financial units.
Convert all comparable financial amounts into a common base unit such as INR.
Handle rupees, thousands, lakhs, and crores correctly when present.
Preserve original values and original units.
Document the conversion.
Verify normalized values with tests.

### Missing Data
Do not automatically convert missing financial values into zero.
Distinguish missing records from genuine zero values.
Show missing financial years.
Avoid misleading charts and calculations.

### Financial Calculations
Calculate:
Revenue growth.
Net profit growth.
Profit margin.
Year-over-year changes.
Revenue and profit trends.
Significant financial changes.

Use:
Revenue Growth = (Current Revenue - Previous Revenue) / Previous Revenue × 100

Net Profit Margin = Net Profit / Revenue × 100

Handle zero or negative denominators safely.

When a metric cannot be calculated reliably, show N/A and explain why.

## 7. ARCHITECTURE

Keep code modular.

Suggested structure:

src/
  components/
    CompanyHeader.jsx
    FinancialOverview.jsx
    RevenueChart.jsx
    ProfitChart.jsx
    CompanyTimeline.jsx
    BusinessInsights.jsx
    AnomalyReport.jsx
    FilingHistory.jsx
    DataQualityPanel.jsx
    EmptyState.jsx
    ErrorState.jsx
  utils/
    dataCleaning.js
    financialMetrics.js
    anomalyDetection.js
    storyGenerator.js
    formatters.js
  data/
  App.jsx
  main.jsx
  index.css

You may adjust this structure if you have a better architectural solution.

Keep business logic outside the UI components.

## 8. RESPONSIVE DESIGN

The application must work on:
Desktop.
Laptop.
Tablet.
Mobile.

On mobile:
KPI cards should stack or adapt into a compact grid.
Charts should resize correctly.
Timeline should remain readable.
Filing history should not overflow horizontally.
Navigation should remain usable.
Text should remain readable.
Avoid horizontal page scrolling.
Keep touch targets accessible.

## 9. EDGE CASES AND ERROR HANDLING

Handle:
Empty JSON.
Invalid JSON.
Missing company details.
Missing financial accounts.
Missing financial years.
Duplicate records.
Revised accounts.
Null values.
Zero revenue.
Negative profit.
Negative financial values.
Inconsistent units.
Invalid dates.
Very large filing lists.
Unexpected JSON schema.
Unresolved anomalies.

Create clear error and empty states.

Never allow the entire application to crash because one filing is malformed.

## 10. TESTING

Create automated tests for important data-processing logic.

Test:
Duplicate detection.
Financial unit conversions.
Revised filing selection.
Revenue growth calculations.
Profit margin calculations.
Missing years.
Zero revenue.
Negative profit.
Invalid dates.
Anomaly detection.
Invalid JSON.
Empty data.

Use realistic test cases based on the actual dataset.

Run:
npm install
npm run build
All available tests

Fix errors rather than just reporting them.

If possible, launch the app and inspect it in a browser using available browser tools.

Verify desktop and mobile layouts.

## 11. README AND PROJECT DOCUMENTATION

Create a professional README.md containing:


Project overview.
Assignment requirements.
Features.
Technology stack.
Architecture.
Folder structure.
How to run locally.
How to build.
How to deploy.
Data cleaning decisions.
Financial calculations.
Anomaly detection methodology.
Known limitations.
AI tools used.
Testing strategy.

Explain the application in simple language suitable for a fresher.

Do not claim features or tests that have not actually been implemented.

## 12. DEPLOYMENT PREPARATION

Prepare the project for deployment on Vercel or GitHub Pages.

Requirements:
Production build works.
JSON loading works in production.
Asset paths are correct.
No unnecessary secrets.
No hardcoded local file paths.
No sign-in requirement.
Public deployment should work.

Create the necessary deployment configuration if required.

Do not claim the application has been deployed unless you actually deploy it and verify the public URL.

## 13. AI ASSISTANCE AND HONESTY

This assignment explicitly permits AI tools.

Make good engineering decisions and explain them in code comments or documentation when useful.

If you encounter a problem:
Inspect the data.
Reproduce the problem.
Find the root cause.
Correct it.
Verify the correction.

Do not invent AI conversations or fabricate debugging evidence.

Do not generate fake company metrics or fictional anomalies.

Keep the application understandable enough for me to explain in an interview and modify live.

## 14. EXECUTION INSTRUCTIONS

Work autonomously in the current workspace.

Do not stop after producing a plan.

Follow this sequence:


Inspect files and actual JSON.
Understand the schema and anomalies.
Create a concise architecture.
Implement the data processing layer.
Implement financial calculations.
Implement anomaly detection.
Implement dynamic company storytelling.
Build the complete UI.
Add responsive styling.
Add tests.
Run tests and production build.
Fix bugs.
Verify the complete application.
Prepare deployment.
Create a final summary.

If a minor decision is not specified, make a sensible engineering decision and proceed.

If an important ambiguity could lead to incorrect financial conclusions, document it and handle it conservatively.

At the end, tell me:
What you built.
The project architecture.
What data problems you found.
How you handled each problem.
Which financial metrics you calculated.
Which tests you ran and their actual results.
Whether the production build passed.
Whether deployment is complete.
What I should manually verify before submitting.

Now inspect the workspace and begin implementing the complete project.

Installing npm dependencies (react, vite, tailwindcss, recharts, lucide-react, vitest) so I can run the test suite, build the app, and verify the rendered UI.

Running the Vitest suite and Vite production build.

Running visual and interactive browser verification across desktop (1440×900) and mobile (390×844) viewports; waiting for the QA verifier report.

Verifying exact date calculations, re-running the test suite, and building the clean production bundle.

I have built the complete FileSure — Company Story Intelligence web application directly inside c:\Users\91741\OneDrive\Desktop\FileSure.

1. What Was Built

A lightweight, client-side React + Vite + Tailwind CSS + Recharts + Lucide React application styled as an editorial financial intelligence dashboard (warm off-white paper canvas, deep navy ink, Newsreader serif headings, Inter tabular numerals, Indian ₹ / Lakhs / Crores formatting):


  
Company Header & One-Minute Executive Brief (CompanyHeader.jsx) — Displays actual company metadata from filings.json, canonical vs raw filing count, reporting period, directors reconstructed from filings, health badge, and an opt-in Unit Sensitivity Toggle for suspected unit-label errors (S1239).

  
Financial Snapshot (FinancialOverview.jsx) — Latest FY revenue, net profit/loss, growth (with multi-year CAGR handling when a prior year is missing or flagged), net profit margin, and capital/ownership indicators (or balance sheet indicators if present in extended JSONs).

  
Interactive Charts (ChartsSection.jsx) —
  
  

  
Revenue Trend (RevenueChart.jsx) with explicit dashed gap bands for missing FYs and amber flag styling for S1239.

  
Revenue vs Net Profit (ProfitChart.jsx) with zero baseline separating losses (crimson) and profits (forest green).

  
Net Profit Margin % (MarginChart.jsx) with connectNulls={false} so missing FY 2020-21 breaks cleanly.

  
Capital Events & Annual Filing Coverage (FilingCoverageChart.jsx) showing equity/debt milestones alongside an Accounts (A) and Annual Return (R) presence matrix.

  

  
Business Insights (BusinessInsights.jsx) — 8 auto-generated insights explicitly separating Fact from Interpretation, with supporting metrics and clickable source filing chips.

  
Business Story Timeline (CompanyTimeline.jsx) — 18 chronological events (filterable by category), including revised filings, inline chronology warnings, and the missing FY 2020-21 gap marker.

  
Data Quality & Anomaly Report (AnomalyReport.jsx) — Expandable, severity- and status-filterable panel with side-by-side evidence and clickable filing links.

  
Searchable Filing History (FilingHistory.jsx) — Search, category & year filters, duplicate/superseded visibility toggle, expandable raw JSON audit inspector, desktop table + mobile stacked cards, and pagination for large datasets.

  
Data Processing Transparency (DataQualityPanel.jsx) — Methodology cards, Accounts Unit Normalization Audit Table, analytical assumptions, and open unresolved items.

  
Custom JSON Loader & Export (DataLoaderModal.jsx) — Upload/paste any JSON, test Empty/Invalid/1,200-filing stress-test presets, and export the cleaned summary JSON.

  
Empty & Error States (EmptyState.jsx, ErrorState.jsx).

  
2. Project Architecture

Business logic is strictly separated from UI components inside src/utils/:


  
formatters.js — INR, Lakhs, Crores, en-IN commas, percentages, ISO dates, FY parsing.

  
dataCleaning.js — Safe schema validation, calendar-validated date parsing (ISO & DD/MM/YYYY), unit normalization to base INR, duplicate detection, and revised Accounts resolution.

  
financialMetrics.js — Contiguous FY spine (never coercing missing years to 0), safe growth/CAGR/margin formulas, and suspected unit-mismatch detection.

  
anomalyDetection.js — Automated anomaly scanner producing severity, impact, handling, status, and evidence.

  
storyGenerator.js — Dynamic executive brief, timeline, and Fact-vs-Interpretation insights.

  
pipeline.js — Safe end-to-end orchestrator analyzeFilings().

  

Original filings.json was left untouched; src/data/filings.json is a verified identical read-only copy bundled by Vite.

3. Data Problems Found & How Each Was Handled

From the 19 raw filings for Tarangini Packaging Private Limited (synthetic note preserved in UI), the pipeline produced 17 canonical records, 1 duplicate, 1 superseded revision, and 10 anomalies (2 critical, 3 warning, 5 informational — 6 resolved, 4 unresolved):


  
ANM-03 · Critical · Unresolved — Impossible Chronology (S1190 vs S1102): Loan repayment S1190 (2019-06-30) is dated 204 days before matching loan registration S1102 (2020-01-20) for Sample Bank (₹1.20 Cr). Both dates are preserved untouched — flagged with the ID-sequence clue rather than guessed.

  
ANM-04 · Critical · Unresolved — Suspected 100× Unit Mismatch (S1239, FY 2023-24): Declared as lakhs (8.91 rev / 0.77 profit = ₹8.91 L / ₹0.77 L), producing an apparent -98.6% drop and +12,522% rebound while margin stayed flat at 8.64%. Default view strictly uses declared lakhs; the opt-in Preview as crores toggle shows hypothetical crores (₹8.91 Cr, +39.7% / +26.2% YoY) with an amber unverified banner.

  
ANM-01 · Warning · Resolved — Duplicate ID & Mixed Date Format (S1081): Identical FY 2018-19 filing appeared twice ("29/10/2019" and "2019-10-29"). Kept the ISO canonical record and retained the duplicate copy in Filing History for auditability.

  
ANM-05 · Warning · Resolved — Mixed Financial Units: Accounts switch across rupees, lakhs, and crores. Normalized strictly to base INR (×1, ×10³, ×10⁵, ×10⁷) with originals preserved.

  
ANM-06 · Warning · Unresolved — Missing FY 2020-21 Accounts: Left as null (never ₹0), rendered as an explicit chart gap with broken margin line, and FY 2021-22 change is shown as a 2-year change / CAGR.

  
ANM-02 · Informational · Resolved — Revised Accounts (S1166 → S1171, FY 2021-22): Selected revised S1171 (rev +₹10.00 L, profit -₹1.70 L) and preserved S1166 as superseded.

  
ANM-07 · Informational · Unresolved — Compliance Gap: Annual returns present for 3 of 9 FYs (2016-17, 2017-18, 2022-23; shareholders grew 2 → 5).

  
ANM-08 · Informational · Resolved — Later Filing (S1129, FY 2019-20): Filed 2021-01-12 (287 days after FY end; statutory COVID-19 extension context noted).

  
ANM-09 & ANM-10 · Informational · Resolved — Rapid Early Growth: FY 2017-18 (+423.9% YoY) and FY 2018-19 (+122.7% YoY).

  
4. Financial Metrics Calculated

  
Normalized INR revenue & net profit for all 8 reported FYs (FY 2016-17 to 2024-25, skipping missing 2020-21).

  
YoY revenue growth ((Current − Previous) ÷ Previous × 100), safe against 0/negative bases.

  
Multi-year change & annualized CAGR across missing gaps and clean anchors (e.g., 2-year growth FY 2022-23 → FY 2024-25 highlighted when FY 2023-24 is flagged).

  
Scale-invariant Net Profit Margin (%) (Net Profit ÷ Revenue × 100).

  
Initial paid-up capital (₹1.00 L), equity raised (₹45.00 L / 15,000 shares), registered debt (₹1.20 Cr), and board/shareholder tracking.

  
5. Tests & Build Results

  
Tests (npm test): Passed — 1 passed (1) file, 20 passed (20) tests in dataPipeline.test.js (74ms). Covers unit conversion, null safety, Indian formatting, date parsing, zero/negative denominators, every anomaly & calculation on filings.json, sensitivity toggle math, malformed/empty JSON, conflicting duplicate IDs, and 1,200-filing performance.

  
Production Build (npm run build): Passed cleanly (dist/ generated in 17.45s with zero errors or warnings).
  
  

  
dist/index.html (1.27 kB)

  
dist/assets/index-BQtv6dc4.css (25.63 kB)

  
dist/assets/icons-Cj8EslDS.js (19.40 kB)

  
dist/assets/index-D9paXSO_.js (144.47 kB)

  
dist/assets/recharts-lzQLYuv4.js (566.63 kB)

  

  
6. Deployment & Documentation

  
Prepared vite.config.js (base: './') and vercel.json for zero-config deployment on Vercel or GitHub Pages.

  
Wrote complete README.md.

  
Deployment status: Prepared locally only — not yet deployed to a public URL.

  
7. Manual Verification Needed Before Submitting

Automated Chrome visual inspection could not attach because Chrome remote debugging (DevToolsActivePort) was not enabled in this environment. Before submitting, please run npm run dev and manually verify:


  
Desktop layout & charts: Confirm tooltips, legends, gap marker for FY21, and axis labels render cleanly with no overlap.

  
Sensitivity toggle: Click Preview as crores and confirm KPI growth, Executive Summary, and Revenue Trend update smoothly, then click Revert to As-Filed Units.

  
Interactive controls: Expand anomalies, filter Timeline categories, search S1081 in Filing History (2 rows), expand raw JSON, and try the Load JSON modal presets (Empty, Invalid JSON, 1,200-Filing Stress Test).

  
Mobile viewport (~390px wide): Confirm zero horizontal scrolling, readable KPI cards, properly resized charts, and clean stacked Filing History cards.

  
Deploy & verify live URL: Push to GitHub and deploy via Vercel (vercel.json is ready), then test the public URL on desktop and phone.

  
You are now acting as a senior software engineer, financial data auditor, product designer, QA engineer, and strict evaluator for the FileSure take-home assignment.

The application has already been implemented in the current workspace.

Your task is NOT to rebuild it blindly or just provide feedback.

Your task is to inspect the complete project, test it against the actual assignment and dataset, identify weaknesses, and directly improve the existing code until it is submission-ready.

The evaluation criteria are:


AI Steering: 35 points
System Architecture: 20 points
Functionality: 20 points
Presentation: 15 points
Design: 10 points

Aim for the highest quality possible within the original 3-hour assignment scope.

IMPORTANT:
Do not fabricate results, test outcomes, AI conversations, or data findings.
Do not claim that a feature works unless you have verified it.
Do not unnecessarily rewrite working code.
Preserve the existing project and improve it incrementally.

==================================================
PHASE 1: STRICT ASSIGNMENT COMPLIANCE AUDIT
==================================================

Read the original FileSure assignment and inspect the current application.

Check whether it genuinely satisfies every requirement:


Shows company history year by year.
Shows revenue and profit trends.
Detects hidden data quality problems.
Explains how anomalies were handled.
Works on desktop and mobile.
Handles empty data.
Handles invalid data.
Handles long filing histories.
Has a public deployment-ready build.
Is understandable to a first-time visitor.

Create a checklist and identify anything missing.

Immediately fix critical omissions.

==================================================
PHASE 2: ACTUAL DATASET AUDIT
==================================================

Inspect the real filings.json file.

Do not rely on previous AI summaries.

Read and analyze the actual data.

Investigate:


Exact duplicates
Duplicate filing IDs
Original and revised financial accounts
Financial unit inconsistencies
Missing financial years
Missing financial values
Invalid dates
Suspicious chronology
Conflicting accounts
Unusual revenue changes
Unusual profit changes
Inconsistent financial metrics
Director changes
Loan-related filings
Share allotments
Other relevant company events

For every issue:


Identify the exact record.
Explain why it is unusual.
Determine whether it is a confirmed data problem or only a possible anomaly.
Decide whether it can safely be corrected.
Record the cleaning decision.
Preserve the original data.
Ensure the frontend explains the problem honestly.

Check that the financial story reflects the actual company filings.

Never use invented company information or hardcoded example metrics.

==================================================
PHASE 3: FINANCIAL CALCULATION VALIDATION
==================================================

Review every financial calculation.

Verify:

Revenue Growth =
(Current Revenue - Previous Revenue) / Previous Revenue × 100

Net Profit Margin =
Net Profit / Revenue × 100

Check:
Correct unit normalization
Correct financial year ordering
Correct treatment of missing values
Correct treatment of negative profits
Correct treatment of zero revenue
Correct revised filing selection
No division by zero
No Infinity or NaN
No misleading growth percentages
No silent conversion of missing values to zero

If a calculation cannot be trusted, display N/A and explain the reason.

Use actual dataset examples to validate the calculations.

==================================================
PHASE 4: BUSINESS STORY QUALITY
==================================================

Inspect the generated company story.

The page should communicate meaningful business information, not just display numbers.

Improve the narrative so that it explains:


How the company evolved
Whether revenue increased or decreased
Whether profitability improved or weakened
Major financial turning points
Important corporate events
Data gaps and limitations
What the available filings do and do not establish

Each insight must be supported by actual data.

Avoid generic AI-style sentences such as:
"The company experienced various changes over time."

Instead, use concise evidence-based observations.

Example structure:

"Revenue increased 18% in FY 2024-25, while net profit declined 7%. This suggests profitability weakened despite higher revenue. The available filings do not establish the reason."

Only use such a statement if the actual data supports it.

==================================================
PHASE 5: DESIGN AND UI POLISH
==================================================

Act as a world-class product designer.

Inspect the actual page in a browser if browser tools are available.

Look for:
Poor typography
Weak visual hierarchy
Excessive whitespace
Crowded sections
Inconsistent spacing
Generic template design
Unnecessary cards
Excessive rounded corners
Poor color choices
Weak chart readability
Misaligned elements
Inconsistent icons
Unclear labels
Bad loading states
Confusing navigation
Poor mobile layout

Improve the interface directly.

Design direction:

Premium financial intelligence SaaS.

Use:
Off-white background
Dark navy text
Muted forest green
Soft neutral borders
Restrained amber and red
Elegant typography
Strong editorial layout
Consistent spacing
Clear section hierarchy
Minimal but meaningful animations

The design should feel like a real product for Indian CAs, lawyers, and business owners.

Do not make the interface look like a generic AI-generated dashboard.

Prioritize readability, trust, clarity, and usability.

==================================================
PHASE 6: MOBILE RESPONSIVENESS
==================================================

Test the application at:


1440px desktop
1024px tablet
768px tablet
390px mobile
360px mobile

Fix:
Horizontal overflow
Broken chart sizing
Tiny text
Unreadable tables
Clipped cards
Overlapping sections
Bad spacing
Broken navigation
Inaccessible controls

On mobile, use appropriate stacking and responsive chart layouts.

Do not simply shrink the desktop UI.

==================================================
PHASE 7: AUTOMATED TESTING
==================================================

Create or improve automated tests.

Test:
Data normalization
Duplicate detection
Revised filing selection
Unit conversion
Revenue growth
Profit margin
Missing financial years
Zero revenue
Negative profit
Invalid dates
Anomaly detection
Invalid JSON
Empty data
Large filing lists

Use realistic test fixtures.

Run the complete test suite.

Run the production build.

Fix every reproducible bug.

Do not claim that tests pass unless they actually pass.

==================================================
PHASE 8: ARCHITECTURE AND CODE QUALITY
==================================================

Inspect the project structure.

Verify that:
Data processing is separated from UI.
Financial calculations are reusable functions.
Anomaly detection is modular.
Story generation is separated from components.
Components have clear responsibilities.
No unnecessary duplication exists.
No huge monolithic component contains all logic.
No unused dependencies remain.
No unnecessary backend or infrastructure exists.
No fabricated data is hardcoded into production components.

Refactor only when it improves maintainability or correctness.

The code should be simple enough for a fresher to explain in an interview.

==================================================
PHASE 9: AI STEERING AND DEMONSTRATION READINESS
==================================================

Review the application from the perspective of the AI Steering evaluation.

Identify meaningful decisions where AI was used and human verification was necessary.

Create a file named INTERVIEW_NOTES.md containing factual project notes:


What the application does.
How the input data flows through the system.
Why this architecture was chosen.
How duplicate records are handled.
How revised financial accounts are handled.
How mixed financial units are normalized.
How financial metrics are calculated.
How anomalies are detected.
How the company story is generated.
What edge cases were tested.
One actual bug or incorrect AI suggestion found during development.
How that issue was identified and fixed.
What limitations remain.
What I would improve with more time.

Do not invent an AI mistake or pretend a human intervention occurred if it did not.

These notes should help me understand the project, not serve as a script to read in the video.

==================================================
PHASE 10: FINAL SUBMISSION CHECK
==================================================

Verify the following:


Application starts successfully.
Production build passes.
Tests pass.
Actual JSON is used.
Financial calculations are trustworthy.
Anomalies are clearly explained.
Responsive design works.
README is complete.
INTERVIEW_NOTES.md exists.
No secrets or credentials are committed.
No unnecessary files exist.
Git repository is ready for public submission.
Deployment instructions are correct.

Prepare a final report with:


Major improvements made.
Actual dataset anomalies found.
Financial calculation validation.
Test results.
Build results.
Mobile responsiveness results.
Remaining limitations.
Deployment readiness.
Any manual steps still required.

Start auditing the existing project now.

Inspect the code and actual data, reproduce problems, implement improvements, run tests, and verify the final result.

Do not stop at recommendations. Make the actual changes.

Running the expanded Vitest suite, clean Vite production build, and runtime wording audit.

I have audited the complete existing project against filings.json, the assignment criteria, and actual runtime outputs, fixed every real defect I found, expanded the test suite, and added INTERVIEW_NOTES.md and .gitignore.

1. Major Improvements Made (Real Bugs Caught & Fixed)

  
Fixed invisible missing-year marker in Recharts (ReferenceArea 0-width bug) — In RevenueChart.jsx, ProfitChart.jsx, and MarginChart.jsx, <ReferenceArea x1="FY21" x2="FY21" /> collapses to zero width on categorical axes in Recharts 2.x. Replaced it with a visible dashed amber <ReferenceLine x="FY21" label="No filing" />, increased margin.top to prevent label clipping, and labeled missing ticks as FY21*.

  
Removed misleading +12,522% YoY headline on S1266 timeline & chart tooltip — Added priorYearIsSuspectedMismatch in financialMetrics.js. storyGenerator.js now titles S1266 as FY 2024-25 Accounts Filed (YoY Flagged), highlights the clean 2-year comparison vs FY 2022-23 (+76.3%, +32.8% CAGR), and explicitly notes why raw YoY vs declared S1239 is distorted.

  
Added partial first-year & precise shareholder-anchor logic — FY 2016-17 started on 11 Jul 2016 (~8.7 months). financialMetrics.js now detects isPartialFirstYear / activeMonths dynamically (surfacing context in S1014, ANM-09, INS-01, and INS-03) and tracks lastUnchangedShareholdersFY (2017-18 instead of 2016-17 for ANM-07 and INS-08).

  
Sharpened evidence-based wording on INS-04 (FY 2019-20 loss) — Dynamically notes loan S1102 (₹1.20 Cr, 20 Jan 2020) was registered during FY 2019-20 and states plainly: "The available filings do not establish the specific cause (no expense breakdown or cash flow statement is included)."

  
Authentic Indian formatting under ₹1 Lakh — Updated formatters.js so amounts under ₹1L render as exact Indian rupees (e.g., ₹77,000 instead of ₹77.0 K).

  
UI/Audit consistency & accessibility —
  
  

  
Added Expand all / Collapse all to AnomalyReport.jsx.

  
Highlighted overridden rows and added an explicit note in DataQualityPanel.jsx when Sensitivity Preview is active so the audit table never appears to contradict KPIs/charts.

  
Added Escape key closing in DataLoaderModal.jsx.

  
Added .gitignore (excludes node_modules/, dist/, .env*, logs).

  
Created factual INTERVIEW_NOTES.md covering architecture, data flow, cleaning decisions, actual bugs found/fixed, and limitations.

  
Synced README.md test count (25 tests).

  

  
2. Actual Dataset Anomalies Confirmed (filings.json — 19 raw → 17 canonical)

  
Critical · Unresolved: S1190 (Loan repaid, 2019-06-30) dated 204 days before S1102 (Loan registered, 2020-01-20) for Sample Bank (₹1.20 Cr); filing ID order suggests a date typo, but dates are preserved untouched.

  
Critical · Unresolved: S1239 (FY 2023-24) declared in lakhs (8.91 rev / 0.77 profit = ₹8.91 L / ₹77,000), creating -98.6% / +12,522% swings while margin holds steady at 8.64%; opt-in Preview as crores toggle shows hypothetical ₹8.91 Cr (+39.7% / +26.2% YoY).

  
Warning · Resolved: Duplicate S1081 (FY 2018-19) with mixed date format ("29/10/2019" vs "2019-10-29"). ISO copy kept; duplicate retained in Filing History.

  
Warning · Resolved: Mixed financial units (rupees, lakhs, crores) normalized strictly to base INR.

  
Warning · Unresolved: Missing FY 2020-21 Accounts (kept null, never ₹0).

  
Info · Resolved: Revised S1171 supersedes S1166 for FY 2021-22 (Rev +₹10.00 L, Profit -₹1.70 L).

  
Info · Unresolved: Annual returns absent for 6 of 9 FYs; shareholders rose from 2 (last recorded in FY 2017-18) to 5 (FY 2022-23).

  
Info · Resolved: Late FY 2019-20 filing S1129 (287 days after FY end; COVID-19 extension noted).

  
Info · Resolved: Rapid expansion in FY 2017-18 (+423.9% vs partial ~8.7-month FY 2016-17) and FY 2018-19 (+122.7%).

  
3. Financial Calculation Validation

All calculations verified directly via Node output & Vitest:


  
FY 2016-17 (S1014, rupees, partial ~8.7 mo): Rev ₹18,40,000 · Profit -₹3,10,000 · Margin -16.85%.

  
FY 2017-18 (S1042, lakhs): Rev ₹96,40,000 · Profit ₹4,10,000 · Margin 4.25% · YoY +423.91%.

  
FY 2018-19 (S1081, lakhs, deduped): Rev ₹2,14,70,000 · Profit ₹18,20,000 · Margin 8.48% · YoY +122.72%.

  
FY 2019-20 (S1129, lakhs): Rev ₹1,98,30,000 · Profit -₹22,60,000 · Margin -11.40% · YoY -7.64%.

  
FY 2020-21: Missing (null, never 0).

  
FY 2021-22 (S1171 revised, lakhs): Rev ₹4,12,90,000 · Profit ₹29,80,000 · Margin 7.22% · 2-yr +108.22% (44.30% CAGR).

  
FY 2022-23 (S1204, crores): Rev ₹6,38,00,000 · Profit ₹54,00,000 · Margin 8.46% · YoY +54.52%.

  
FY 2023-24 (S1239, declared lakhs): Rev ₹8,91,000 · Profit ₹77,000 · Margin 8.64% · YoY -98.60% (hypothetical if crores: ₹8.91 Cr, +39.66% YoY).

  
FY 2024-25 (S1266, lakhs): Rev ₹11,24,60,000 · Profit ₹1,02,30,000 · Margin 9.10% · Clean 2-yr vs FY 2022-23: +76.27% (+32.77% CAGR).

  
4. Test & Build Results

  
Tests (npm test): Passed — 1 passed (1) file, 25 passed (25) tests in 215ms (src/__tests__/dataPipeline.test.js), including 5 new tests for exact ₹ formatting under ₹1L, partial FY 2016-17, S1266 timeline caution, FY 2019-20 insight referencing S1102, zero-revenue/unknown-unit safety, and ambiguous same-date FY filings.

  
Production Build (npm run build): Passed cleanly (dist/ built in 16.58s, zero errors or warnings).

  
5. Mobile Responsiveness Results

  
Verified structurally in code (overflow-x: hidden on body, scrollable mobile nav strip, stacked KPI cards, min-w-0 responsive Recharts containers, mobile stacked Filing History cards instead of wide tables, scrollable coverage strip and audit tables).

  
Not visually verified in a live browser: automated Chrome attachment was blocked because Chrome remote debugging (DevToolsActivePort) was unavailable in this environment. I have not claimed live screenshot verification at 1440px, 1024px, 768px, 390px, or 360px.

  
6. Remaining Limitations & Manual Steps Before Submitting

  
Initialize Git: No .git repository is initialized yet (git init, commit with the new .gitignore, push to GitHub).

  
Visual QA: Run npm run dev and visually inspect 1440px, 1024px, 768px, 390px, and 360px — specifically checking the new dashed "No filing" FY21 marker on all 3 charts, the Sensitivity Preview banner & audit table highlight, Expand/Collapse all in Anomalies, and Escape key in Load JSON modal.

  
Deploy: Prepared via vite.config.js (base: './') and vercel.json, not yet deployed to a public URL. Push to GitHub and connect to Vercel, then verify the live URL.

  
Data limits: No balance sheet, expense breakdown, or cash flows exist in filings.json; S1239 and S1190 require signed MCA PDFs for confirmation.

  
The strict audit is complete. The application has 25 passing tests and a successful production build.

Now perform the final pre-submission stage.

Do not unnecessarily modify the existing financial calculations or anomaly logic.

Tasks:


Start the application and inspect the real UI in a browser if browser tools are available.
Fix any visual problems found.
Verify the 2023-24 sensitivity preview is clearly hypothetical and does not replace the declared financial values.
Verify the missing FY 2020-21 is never represented as zero.
Verify all charts and timelines use the correct processed financial data.
Verify anomaly details are understandable to a first-time visitor.
Verify the responsive layout on desktop and mobile.
Verify there are no broken links, console errors, or runtime crashes.
Verify npm run build and npm test again.
Review README.md and INTERVIEW_NOTES.md for accuracy.
Prepare the project for GitHub and Vercel deployment.
Provide exact commands for pushing to GitHub and deploying.
Do not fabricate deployment URLs, screenshots, test results, or AI chat exports.
Do not create fake interview experiences or AI debugging stories.

At the end, provide a concise checklist of the remaining manual submission steps.

Prioritize correctness, evidence, and honest reporting over cosmetic changes.

Running final code hygiene scan, Vitest suite, Vite production build, and bundle/data integrity checks.

Pre-submission verification is complete. No financial calculations or anomaly logic were altered.

Verification Results
Check	Status	Actual Evidence
Live Browser UI Inspection	Blocked (not run)	C:\Users\91741\AppData\Local\Google\Chrome\User Data\DevToolsActivePort returned False — Chrome remote debugging is not enabled in this environment, so I could not inspect screenshots or runtime console logs in a real browser.
FY 2023-24 (S1239) Sensitivity Isolation	Passed	Verified via Node: Base mode uses declaredUnit: 'lakhs', rev: 891000, overridden: false. Sensitivity mode sets effectiveUnit: 'crores', rev: 89100000, overridden: true while leaving raw (unit: 'lakhs', rev: 8.91, prof: 0.77) and the Unit Normalization Audit Table (originalUnit: 'lakhs', revInr: 891000) unchanged. All 10 anomalies remain visible and ANM-04 states raw filings.json is unchanged.
Missing FY 2020-21 Never Zero	Passed	Both Base and Sensitivity modes keep FY 2020-21 strictly as { isMissing: true, rev: null, prof: null, margin: null }. All three trend charts mark FY21* with a dashed "No filing" ReferenceLine and MarginChart uses connectNulls={false}.
Navigation & Anchor Links	Passed	Every link in NavBar.jsx matches an exact section ID (#top, #overview, #charts, #insights, #timeline, #anomalies, #filings, #transparency).
Code Hygiene Scan	Passed	Zero console.log, console.warn, console.error, TODO, or FIXME matches across src/.
Automated Tests (npm test)	Passed	1 passed (1) file, 25 passed (25) tests in 108ms (dataPipeline.test.js).
Production Build (npm run build)	Passed	Built cleanly in 15.80s with zero errors or warnings. dist/index.html uses relative ./assets/... paths (base: './' in vite.config.js), ready for Vercel or GitHub Pages.
Source Data Integrity	Passed	Compare-Object filings.json src\data\filings.json returned zero differences.
Documentation Review	Passed	README.md and INTERVIEW_NOTES.md contain no stale counts or fabricated URLs/results.
Git & Deployment Config	Ready locally	.gitignore and vercel.json are in place. No .git repo is initialized yet and nothing has been deployed.

(No visual issues could be patched in this turn because automated Chrome inspection was unavailable; no fabricated screenshots or URLs are included.)

Exact Commands to Push to GitHub & Deploy
powershell
# 1. Initialize Git and commit (node_modules/ and dist/ are excluded by .gitignore)
cd C:\Users\91741\OneDrive\Desktop\FileSure
git init
git branch -M main
git add .
git status   # verify node_modules/ and dist/ are NOT staged
git commit -m "Initial commit: FileSure Company Story Intelligence"
# 2. Push to your GitHub repository (replace <YOUR_USERNAME>/<YOUR_REPO>)
git remote add origin https://github.com/<YOUR_USERNAME>/<YOUR_REPO>.git
git push -u origin main
# 3. Deploy to Vercel (Option A: CLI)
npx vercel --prod
# (Option B: Vercel Dashboard — recommended)
# Import your GitHub repo at https://vercel.com/new
# Vercel auto-detects Vite + vercel.json (build: npm run build, output: dist)
Remaining Manual Submission Checklist

  
Run npm run dev and visually inspect at desktop (1440px, 1024px), tablet (768px), and mobile (390px, 360px):
  
  

  
Check the dashed "No filing" FY21 marker and "FY21*" tick label across Revenue, Profit, and Margin charts (confirm no label clipping on mobile).

  
Toggle Preview as crores and confirm the amber disclaimer banner, updated KPIs/charts, and preview: crores highlight inside the Audit Table — then revert.

  
Check anomaly cards expand/collapse smoothly and Expand all / Collapse all works.

  
Check Filing History search (S1081 → 2 rows), raw JSON inspector, and mobile stacked cards (confirm zero horizontal page scroll).

  
Open Load JSON modal, press Escape to close, and verify the Empty, Invalid JSON, and 1,200-Filing Stress Test presets.

  
Check browser DevTools Console for zero errors/warnings.

  

  
Initialize Git & push to a public GitHub repository using the commands above.

  
Deploy to Vercel (or GitHub Pages) and test the live public URL on both desktop and phone.

  
Review INTERVIEW_NOTES.md so you can walk through every data-cleaning decision, financial formula, and bug fix in your own words.

  
Submit the public GitHub repository URL and live deployed URL (note: include no secrets — none exist in this repo).
