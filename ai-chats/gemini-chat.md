# You said

help me build it first made me understand the topic and then give step by step instructions how to complete it'

# Gemini said

You have about **3 hours left** before the **11:59 pm IST** deadline, so let's quickly break down what this project is really about and then walk through a fast, high-scoring plan to finish it.

## Understanding the Project

**What FileSure does:** [FileSure](https://www.filesure.in/) organizes official records of Indian companies and LLPs from the Ministry of Corporate Affairs (MCA)—things like master data, directors, annual filings, and financials. Raw MCA filings are dense, repetitive, and full of errors.

**What they're asking you to build:** A single web page called **"A company's story"** that takes a messy JSON file of a made-up company's filings and turns it into a clean, scannable story that a CA, lawyer, or business owner can grasp in under a minute. Specifically, it must:

- Show what happened to the company year by year (e.g., timeline of key events and filings).
- Visualize how revenue and profit changed over time.
- Catch problems hidden in the data (duplicates, missing values, impossible dates, unit mismatches, inconsistent totals, etc.) and clearly tell the reader how you handled them.
- Work seamlessly on both phone and laptop.
- Handle bad inputs gracefully (empty, wrong/corrupt, or very long JSON).

**How they grade you (100 pts total):**

- AI steering (35 pts) — the biggest slice! They read your unedited chat logs to see if you prompt clearly, verify outputs, catch AI mistakes, and push back instead of blindly accepting the first answer.
- System architecture (20 pts) — clean separation of data parsing/cleaning logic from UI components.
- Functionality (20 pts) — finds all hidden data bugs, handles edge cases, works smoothly.
- Presentation (15 pts) — your 5–10 min unscripted video.
- Design (10 pts) — clarity, typography, spacing, and mobile responsiveness.

## Step-by-Step Plan (3-Hour Sprint)

**1.Download and Inspect the JSON (15 min):**Prerequisite.Click [Download the filings (JSON)](https://careers.filesure.in/public/data/filings.json) on the page and open the file in VS Code. Before writing any code, skim every field and note down any weirdness you spot (missing keys, negative/zero values, duplicate filings, wrong date formats, outliers).
*Verification:* You have a rough checklist of the data structure and at least 3–5 suspected anomalies written down.

**2.Set Up Your Project & Folder Structure (15 min):**React + Vite + Tailwind.Scaffold a lightweight frontend (e.g., **React + Vite + Tailwind CSS** with **Recharts** for revenue/profit charts). Create a clean folder split: a data-processing module (parsing, validation, anomaly detection) separate from your UI components. Also create an `ai-chats/` folder right now so you don't forget it later.
*Verification:* Your local dev server runs and your repo is initialized with an `ai-chats/` folder.

**3.Build the Data-Cleaning Layer First (35 min):**Steer your AI carefully.Feed the JSON schema and your anomaly notes to your AI tool. Ask it to write a parser that: (1) normalizes valid filings year by year, (2) flags every data problem with a clear explanation of what was wrong and how it was handled (kept, skipped, corrected, or warned), and (3) handles empty, malformed, or very large JSON files without crashing. Test the output yourself and fix anything the AI missed.
*Verification:* You can load the provided JSON, an empty file, and broken JSON, and each shows a sensible result or helpful error state.

**4.Design and Build the Story Page (55 min):**Desktop + Mobile.Build four clear sections with clean typography and generous spacing:

1. Company Snapshot — one-paragraph summary + key metrics (latest revenue, profit, years covered, data health badge).
2. Revenue & Profit Chart — interactive bar/line chart showing trends year by year.
3. Year-by-Year Timeline — chronological cards showing what happened each year.
4. Data Quality & Edge Cases — a transparent breakdown of every issue found and how you handled it, plus an option to upload/paste custom JSON so reviewers can test empty/wrong/long inputs.
Verification: Resize your browser to ~375px width (or use Chrome DevTools mobile view) and confirm nothing overflows horizontally or looks cramped.

**5.Export AI Chats & Deploy (25 min):**GitHub + Vercel/Netlify.Push all code to a **public GitHub repository**. Export **every** AI conversation you used as **Markdown (.md)** (using a chat-export browser extension or editor export—not screenshots or PDFs, and do not ask the AI to rewrite the chat) and place them inside `ai-chats/`. Deploy the app to **Vercel**, **Netlify**, or **GitHub Pages**.
*Verification:* Open your live link in an Incognito window (no login required) and open each `.md` file in `ai-chats/` on GitHub to confirm your full prompts are visible.

**6.Record a 5-Minute Unscripted Video (20 min):**Camera + Screen share.Turn on your camera and share your screen. Walk through: (1) the live page like a user, (2) tracing one filing from raw JSON to UI, (3) key design/architecture decisions, (4) a real example of where the AI got something wrong, and (5) how you caught and fixed it. **Do not read from a script**—rough bullet points on paper are fine.
*Verification:* Video is 5–10 minutes long, audio and screen are clear, and the link is accessible to anyone.

**7.Submit Before 11:59 pm IST (15 min):**Final check.Go to the [Send your work](https://careers.filesure.in/project/send) tab and submit all four required items: (1) Live link, (2) Public GitHub repo URL, (3) AI chat links (plus the `.md` files already in `ai-chats/`), and (4) Video link.
*Verification:* Every link opens without asking for sign-in, and the submission confirmation appears.

> ⚠️ **WARNING: Mandatory Deliverables**
> FileSure explicitly states that submissions **without unedited AI chats (.md in ai-chats/) and the video** are not reviewed—and reading from a script disqualifies the project. Prioritize leaving enough time for steps 5 and 6.

# You said

I'll paste the JSON filings here. Help me find every hidden data problem and anomaly.

# Gemini said

Go ahead and paste the JSON here (if it's very long, you can paste it in chunks).

Once you share it, I'll check every field and flag things like:

- Schema & typing issues: missing keys, null/empty strings, numbers stored as strings, inconsistent field names
- Duplicates & conflicts: repeated filings for the same year or form with differing values
- Date & timeline anomalies: impossible dates, wrong formats, filing dates before financial year-end, out-of-order events
- Financial & unit bugs: unit mismatches (e.g., lakhs vs. crores vs. rupees), broken totals, sudden unexplained jumps, negative revenue or odd profit margins
- Company/director inconsistencies: name variations, DIN/CIN mismatches, overlapping or impossible appointment/resignation dates

Paste it whenever you're ready!

# You said

i have inspected it now?

# Gemini said

Awesome—if you'd like me to double-check your list for any hidden bugs you might have missed, just paste the JSON (or your notes) here.

Otherwise, move straight to **Step 2: Set up the project & build the data-cleaning layer first**. Remember: FileSure grades **AI steering (35 pts)** and **System architecture (20 pts)** heavily, so keeping parsing separate from UI will score you easy points.

1. Scaffold the project
Create a React + Vite + Tailwind app (with recharts for the revenue/profit chart) and initialize Git with an ai-chats/ folder ready for your exported .md logs.src/
├── data/          # parsing, normalization, anomaly detection (pure functions, no UI)
├── components/    # Snapshot, FinancialsChart, Timeline, DataQualityPanel, UploadBar
└── App.jsx
ai-chats/          # put your unedited .md chat exports here later
2. Build the pure data processor (src/data/parseFilings.js) before touching the UI
Feed your JSON schema and the weirdness you spotted to your AI coding tool, and ask it to return a structured object with:summary — company metadata, years covered, latest revenue/profit, and overall data-health scoreyearlyStory — normalized chronological array (one entry per financial year with events + financials)issues — array of every anomaly found, each with { severity, field, year, problem, howHandled }Safe input handling — explicit states for empty, invalid JSON, wrong shape, and very large files so the app never crashes
3. Verify before moving on
Manually compare 2–3 years from the raw JSON against your parser's output. If the AI silently dropped a weird record or guessed a unit instead of flagging it, push back and tell it to fix it—that's also a great example to mention in your 5-minute video later.

# You said

give code

# Gemini said

Here is a clean, ready-to-run starter app with **strict separation between data parsing (src/data/parseFilings.js) and UI (src/App.jsx)**. Since you haven't pasted the exact JSON schema yet, the parser uses flexible field-name matching and flags common MCA-style anomalies—you can tweak the field keys in `src/data/parseFilings.js` to match your downloaded file.

## 1. Project Setup

Run these in PowerShell inside your project folder:

Bash

```shell
npm create vite@latest company-story -- --template react
cd company-story
npm install recharts lucide-react
npm install -D tailwindcss @tailwindcss/vite
mkdir ai-chats src\data
```

In `vite.config.js`, add the Tailwind plugin:

```javascript
import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';
import tailwindcss from '@tailwindcss/vite';

export default defineConfig({
  plugins: [react(), tailwindcss()],
});
```

In `src/index.css`, replace everything with:

```css
@import "tailwindcss";
```

## 2. Data Parser & Anomaly Detector (src/data/parseFilings.js)

```javascript
const MAX_SIZE_BYTES = 5 * 1024 * 1024; // 5 MB safety limit
const MAX_RECORDS = 500;

function toNumber(val) {
  if (val === null || val === undefined || val === '') return null;
  if (typeof val === 'number') return Number.isFinite(val) ? val : null;
  if (typeof val === 'string') {
    const cleaned = val.replace(/[₹,\s]/g, '');
    const num = Number(cleaned);
    return Number.isFinite(num) ? num : null;
  }
  return null;
}

function normalizeYear(raw) {
  if (!raw) return null;
  const s = String(raw).trim();
  const match = s.match(/(20\d{2}|19\d{2})/);
  return match ? Number(match[1]) : null;
}

export function parseFilings(rawInput) {
  const issues = [];

  // 1. Empty / missing input check
  if (!rawInput || (typeof rawInput === 'string' && !rawInput.trim())) {
    return {
      status: 'empty',
      message: 'No JSON provided. Upload or paste a filings file to view the company story.',
      company: null,
      yearly: [],
      issues: [],
    };
  }

  // 2. Oversized payload check
  if (typeof rawInput === 'string' && rawInput.length > MAX_SIZE_BYTES) {
    return {
      status: 'error',
      message: `Input is too large (${(rawInput.length / 1024 / 1024).toFixed(1)} MB). Maximum supported size is 5 MB.`,
      company: null,
      yearly: [],
      issues: [],
    };
  }

  // 3. Parse JSON safely
  let data;
  try {
    data = typeof rawInput === 'string' ? JSON.parse(rawInput) : rawInput;
  } catch (err) {
    return {
      status: 'error',
      message: `Invalid JSON format: ${err.message}`,
      company: null,
      yearly: [],
      issues: [],
    };
  }

  // 4. Locate company metadata and filings array
  const company = {
    name: data?.company?.name || data?.companyName || data?.name || 'Unknown Company',
    cin: data?.company?.cin || data?.cin || 'Not provided',
    sector: data?.company?.sector || data?.sector || 'General',
  };

  let rawFilings = Array.isArray(data)
    ? data
    : data?.filings || data?.records || data?.years || [];

  if (!Array.isArray(rawFilings) || rawFilings.length === 0) {
    return {
      status: 'empty',
      message: 'The JSON loaded successfully, but no filing records were found.',
      company,
      yearly: [],
      issues: [{
        severity: 'warning',
        year: '—',
        problem: 'Missing or empty filings array',
        action: 'Stopped rendering charts and showed an empty-state message.',
      }],
    };
  }

  if (rawFilings.length > MAX_RECORDS) {
    issues.push({
      severity: 'warning',
      year: 'All',
      problem: `Very long input (${rawFilings.length} records).`,
      action: `Truncated display to the first ${MAX_RECORDS} records to keep the page responsive.`,
    });
    rawFilings = rawFilings.slice(0, MAX_RECORDS);
  }

  // 5. Normalize, deduplicate, and detect anomalies
  const seenKeys = new Map();
  const byYear = new Map();

  rawFilings.forEach((item, idx) => {
    const year = normalizeYear(item.year || item.fy || item.financialYear || item.date);
    if (!year) {
      issues.push({
        severity: 'error',
        year: 'Unknown',
        problem: `Record #${idx + 1} is missing a valid financial year.`,
        action: 'Skipped from timeline and charts so totals are not distorted.',
      });
      return;
    }

    const revRaw = item.revenue ?? item.turnover ?? item.sales;
    const profitRaw = item.profit ?? item.netProfit ?? item.pat;
    const revenue = toNumber(revRaw);
    const profit = toNumber(profitRaw);
    const form = item.form || item.formType || item.type || 'Filing';
    const event = item.event || item.summary || item.description || `${form} filed`;

    if (typeof revRaw === 'string' && revenue !== null) {
      issues.push({
        severity: 'info',
        year,
        problem: `Revenue was stored as text ("${revRaw}").`,
        action: 'Stripped symbols/commas and converted to a number.',
      });
    }
    if (revenue !== null && revenue < 0) {
      issues.push({
        severity: 'warning',
        year,
        problem: `Negative revenue reported (${revenue}).`,
        action: 'Kept as flagged so the reader can inspect the filing.',
      });
    }
    if (revenue !== null && profit !== null && profit > revenue) {
      issues.push({
        severity: 'warning',
        year,
        problem: `Profit (${profit}) exceeds revenue (${revenue}).`,
        action: 'Displayed with a warning badge (could be other income or a unit mismatch).',
      });
    }

    // Duplicate detection (same year + form)
    const dedupKey = `${year}-${form}`;
    if (seenKeys.has(dedupKey)) {
      issues.push({
        severity: 'warning',
        year,
        problem: `Duplicate ${form} entry detected.`,
        action: 'Kept the latest entry and excluded the duplicate from chart totals.',
      });
    }
    seenKeys.set(dedupKey, true);

    const existing = byYear.get(year) || {
      year,
      revenue: null,
      profit: null,
      events: [],
      hasWarning: false,
    };

    if (revenue !== null) existing.revenue = revenue;
    if (profit !== null) existing.profit = profit;
    existing.events.push({ form, event, date: item.filingDate || item.date || null });
    if ((revenue !== null && revenue < 0) || (revenue !== null && profit !== null && profit > revenue)) {
      existing.hasWarning = true;
    }

    byYear.set(year, existing);
  });

  const yearly = Array.from(byYear.values()).sort((a, b) => a.year - b.year);

  return {
    status: 'ok',
    message: null,
    company,
    yearly,
    issues,
  };
}
```

## 3. Main Story Page (src/App.jsx)

```javascript
import { useMemo, useState } from 'react';
import {
  ResponsiveContainer,
  BarChart,
  Bar,
  XAxis,
  YAxis,
  Tooltip,
  CartesianGrid,
  Legend,
} from 'recharts';
import { AlertTriangle, CheckCircle2, Info, Upload } from 'lucide-react';
import { parseFilings } from './data/parseFilings';

const formatCurrency = (val) => {
  if (val === null || val === undefined) return '—';
  return new Intl.NumberFormat('en-IN', {
    style: 'currency',
    currency: 'INR',
    maximumFractionDigits: 0,
  }).format(val);
};

export default function App() {
  const [rawText, setRawText] = useState('');
  const result = useMemo(() => parseFilings(rawText), [rawText]);

  const handleFileUpload = (e) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => setRawText(String(reader.result || ''));
    reader.readAsText(file);
  };

  const latest = result.yearly.at(-1);

  return (
    <div className="min-h-screen bg-slate-50 text-slate-900">
      <div className="mx-auto max-w-5xl px-4 py-8 sm:px-6">
        {/* Header & Upload */}
        <header className="mb-8 flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
          <div>
            <p className="text-xs font-semibold uppercase tracking-wider text-indigo-600">
              FileSure • Company Story
            </p>
            <h1 className="mt-1 text-2xl font-bold tracking-tight sm:text-3xl">
              {result.company?.name || "A company's story"}
            </h1>
            {result.company?.cin && (
              <p className="mt-1 text-sm text-slate-500">
                CIN: {result.company.cin} • {result.company.sector}
              </p>
            )}
          </div>

          <label className="inline-flex cursor-pointer items-center gap-2 rounded-lg bg-indigo-600 px-4 py-2 text-sm font-medium text-white shadow-sm hover:bg-indigo-700">
            <Upload className="h-4 w-4" />
            Upload filings JSON
            <input
              type="file"
              accept=".json,application/json"
              onChange={handleFileUpload}
              className="hidden"
            />
          </label>
        </header>

        {/* Paste box for quick testing (empty, wrong, or long JSON) */}
        <section className="mb-8 rounded-xl border border-slate-200 bg-white p-4 shadow-sm">
          <label className="block text-sm font-medium text-slate-700">
            Or paste raw JSON filings directly
          </label>
          <textarea
            value={rawText}
            onChange={(e) => setRawText(e.target.value)}
            rows={4}
            placeholder='{"company": {"name": "Acme Pvt Ltd"}, "filings": [...]}'
            className="mt-2 w-full rounded-lg border border-slate-300 bg-slate-50 p-3 font-mono text-xs focus:border-indigo-500 focus:outline-none"
          />
        </section>

        {/* Empty / Error states */}
        {result.status !== 'ok' && (
          <div className="rounded-xl border border-dashed border-slate-300 bg-white p-8 text-center">
            <p className="text-sm text-slate-600">{result.message}</p>
          </div>
        )}

        {result.status === 'ok' && (
          <div className="space-y-8">
            {/* 1. Snapshot Metrics */}
            <section className="grid grid-cols-1 gap-4 sm:grid-cols-3">
              <div className="rounded-xl border border-slate-200 bg-white p-5 shadow-sm">
                <p className="text-xs font-medium text-slate-500">Latest Revenue ({latest?.year})</p>
                <p className="mt-1 text-2xl font-bold">{formatCurrency(latest?.revenue)}</p>
              </div>
              <div className="rounded-xl border border-slate-200 bg-white p-5 shadow-sm">
                <p className="text-xs font-medium text-slate-500">Latest Profit ({latest?.year})</p>
                <p className="mt-1 text-2xl font-bold">{formatCurrency(latest?.profit)}</p>
              </div>
              <div className="rounded-xl border border-slate-200 bg-white p-5 shadow-sm">
                <p className="text-xs font-medium text-slate-500">Data Quality Checks</p>
                <p className="mt-1 flex items-center gap-2 text-2xl font-bold">
                  {result.issues.length === 0 ? (
                    <>
                      <CheckCircle2 className="h-6 w-6 text-emerald-600" />
                      Clean
                    </>
                  ) : (
                    <>
                      <AlertTriangle className="h-6 w-6 text-amber-500" />
                      {result.issues.length} flagged
                    </>
                  )}
                </p>
              </div>
            </section>

            {/* 2. Revenue & Profit Chart */}
            <section className="rounded-xl border border-slate-200 bg-white p-5 shadow-sm">
              <h2 className="mb-4 text-lg font-semibold">Revenue & Profit Over Time</h2>
              <div className="h-72 w-full">
                <ResponsiveContainer width="100%" height="100%">
                  <BarChart data={result.yearly}>
                    <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" />
                    <XAxis dataKey="year" />
                    <YAxis />
                    <Tooltip formatter={(v) => formatCurrency(v)} />
                    <Legend />
                    <Bar dataKey="revenue" name="Revenue" fill="#4f46e5" radius={[4, 4, 0, 0]} />
                    <Bar dataKey="profit" name="Profit" fill="#10b981" radius={[4, 4, 0, 0]} />
                  </BarChart>
                </ResponsiveContainer>
              </div>
            </section>

            {/* 3. Year-by-Year Timeline */}
            <section className="rounded-xl border border-slate-200 bg-white p-5 shadow-sm">
              <h2 className="mb-4 text-lg font-semibold">Year-by-Year Story</h2>
              <div className="space-y-4">
                {result.yearly.map((y) => (
                  <div
                    key={y.year}
                    className="rounded-lg border border-slate-100 bg-slate-50 p-4"
                  >
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <h3 className="text-base font-bold text-slate-900">FY {y.year}</h3>
                      <div className="text-xs text-slate-600">
                        Rev: <span className="font-semibold">{formatCurrency(y.revenue)}</span> • Profit:{' '}
                        <span className="font-semibold">{formatCurrency(y.profit)}</span>
                      </div>
                    </div>
                    <ul className="mt-2 space-y-1 text-sm text-slate-700">
                      {y.events.map((ev, i) => (
                        <li key={i}>
                          <span className="font-medium text-indigo-700">{ev.form}:</span> {ev.event}
                        </li>
                      ))}
                    </ul>
                  </div>
                ))}
              </div>
            </section>

            {/* 4. Data Quality & How We Handled Issues */}
            <section className="rounded-xl border border-slate-200 bg-white p-5 shadow-sm">
              <h2 className="mb-3 text-lg font-semibold">Data Issues Found & How We Handled Them</h2>
              {result.issues.length === 0 ? (
                <p className="text-sm text-emerald-700">No anomalies were detected in this dataset.</p>
              ) : (
                <div className="space-y-3">
                  {result.issues.map((issue, idx) => (
                    <div
                      key={idx}
                      className="flex gap-3 rounded-lg border border-amber-200 bg-amber-50 p-3 text-sm"
                    >
                      {issue.severity === 'info' ? (
                        <Info className="mt-0.5 h-4 w-4 shrink-0 text-sky-600" />
                      ) : (
                        <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0 text-amber-600" />
                      )}
                      <div>
                        <p className="font-medium text-slate-900">
                          [{issue.year}] {issue.problem}
                        </p>
                        <p className="text-slate-600">Handled: {issue.action}</p>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </section>
          </div>
        )}
      </div>
    </div>
  );
}
```

## 4. Run It

Bash

```shell
npm run dev
```

Upload your downloaded JSON file in the browser. If any fields in your actual JSON use different key names (or if you spot specific anomalies in the file that aren't caught yet), paste the JSON keys or a sample record here and I'll tighten `parseFilings.js` to catch every single one.

# You said

next

# Gemini said

You have roughly **3 hours and 20 minutes** left before the **11:59 pm IST** deadline on the [FileSure project page](https://careers.filesure.in/project). Since your starter code is already in place, the next moves are **deploying it, exporting your AI chats, recording the unscripted video, and submitting**.

## 1. Deploy to a Free Host (Live Link)

1. Initialize Git, commit your code (including the ai-chats/ folder), and push to a public GitHub repository.
2. Import that repo on Vercel or Netlify (or enable GitHub Pages) and deploy.
3. Verify the live URL in an Incognito/private window so you know it opens with no sign-in required.

## 2. Export Unedited AI Chats (ai-chats/)

- FileSure requires Markdown (.md) exports—not PDFs, screenshots, or AI-rewritten summaries—and asks for share links where supported.
- Save every conversation you used for this project into ai-chats/ in your repo, then open each .md file on GitHub to confirm your full prompts are present.
- Push the updated repo so the exported chats are part of the public repository.

## 3. Record the 5–10 Minute Unscripted Video

Turn on your camera and share your screen. Keep **rough bullet points on paper only** (no script) and cover:

- Product walkthrough: Upload/paste the filings JSON and test an edge case (empty, malformed, or very long input) as a CA, lawyer, or business owner would.
- Architecture trace: Follow one filing from raw input through parseFilings.js into the chart, timeline, and issues panel.
- Trade-offs & AI steering: What you kept vs. skipped, where you pushed back on the AI, one real mistake it made, and how you caught and fixed it.

## 4. Submit on FileSure

Open the [Send your work](https://careers.filesure.in/project/send) tab and attach all four deliverables before **11:59 pm IST**:

1. Live page URL
2. Public GitHub repository URL
3. AI chat links (matching the .md files in ai-chats/)
4. Video link
