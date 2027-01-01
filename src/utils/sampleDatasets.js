/**
 * Built-in edge-case datasets for live QA & interview demonstration.
 * Default dataset always comes from src/data/filings.json (unmodified copy of filings.json).
 */

export function generateLargeStressDataset(rowCount = 1200) {
  const filings = [
    {
      id: 'L1000',
      form: 'Incorporation',
      filed: '2010-04-12',
      financial_year: null,
      directors: ['Ananya Verma', 'Rohan Kulkarni'],
      capital_inr: 500000,
    },
  ];

  // Add realistic annual accounts across 15 years (with 1 missing year)
  for (let i = 0; i < 15; i += 1) {
    const startYear = 2010 + i;
    if (startYear === 2020) continue; // missing year
    const fy = `${startYear}-${String((startYear + 1) % 100).padStart(2, '0')}`;
    const revLakhs = Math.round((45 * Math.pow(1.26, i) + (i % 3 === 0 ? 12 : -5)) * 10) / 10;
    const margin = i < 2 ? -0.08 : 0.06 + (i % 4) * 0.015;
    filings.push({
      id: `L${1010 + i * 5}`,
      form: 'Accounts',
      filed: `${startYear + 1}-10-${String(10 + (i % 15)).padStart(2, '0')}`,
      financial_year: fy,
      unit: i >= 10 ? 'crores' : 'lakhs',
      revenue: i >= 10 ? Number((revLakhs / 100).toFixed(2)) : revLakhs,
      profit: i >= 10 ? Number(((revLakhs * margin) / 100).toFixed(2)) : Number((revLakhs * margin).toFixed(1)),
    });
  }

  // Pad with realistic governance/compliance filings to test pagination & rendering speed
  const fillerForms = ['Annual return', 'Director joined', 'Director left', 'Share allotment', 'Loan registered'];
  for (let i = filings.length; i < rowCount; i += 1) {
    const form = fillerForms[i % fillerForms.length];
    const year = 2011 + (i % 14);
    const month = String(1 + (i % 12)).padStart(2, '0');
    const day = String(1 + (i % 27)).padStart(2, '0');
    const base = {
      id: `L${2000 + i}`,
      form,
      filed: `${year}-${month}-${day}`,
      financial_year: form === 'Annual return' ? `${year - 1}-${String(year % 100).padStart(2, '0')}` : null,
    };
    if (form === 'Annual return') base.shareholders = 3 + (i % 12);
    if (form.includes('Director')) base.name = `Director #${(i % 18) + 1}`;
    if (form === 'Share allotment') {
      base.shares = 1000 + (i % 5) * 500;
      base.raised_inr = 200000 + (i % 5) * 100000;
    }
    if (form === 'Loan registered') {
      base.lender = 'Demo Commercial Bank';
      base.amount_inr = 2500000;
    }
    filings.push(base);
  }

  return {
    note: 'Synthetic large-scale stress test dataset (generated client-side).',
    company: 'Deccan Precision Systems Private Limited (Stress Test)',
    filings,
  };
}

export const SAMPLE_PRESETS = {
  empty: JSON.stringify({ company: 'Empty Sample Pvt Ltd', filings: [] }, null, 2),
  malformed: '{ "company": "Broken JSON Pvt Ltd", "filings": [ { "id": "X1", ',
};

