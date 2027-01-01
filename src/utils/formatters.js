/**
 * Formatting helpers tailored for Indian financial conventions (INR, Lakhs, Crores, en-IN commas).
 * Every helper safely handles null, undefined, NaN, Infinity, and negative values.
 */

export function isFiniteNumber(value) {
  return typeof value === 'number' && Number.isFinite(value);
}

/**
 * Format exact rupee amount using Indian numbering system (e.g. ₹1,12,46,000).
 */
export function formatINR(value, options = {}) {
  if (!isFiniteNumber(value)) return 'N/A';
  const { decimals = 0, showSign = false } = options;
  const isNegative = value < 0;
  const abs = Math.abs(value);
  const formatted = new Intl.NumberFormat('en-IN', {
    minimumFractionDigits: decimals,
    maximumFractionDigits: decimals,
  }).format(abs);
  const prefix = isNegative ? '-₹' : showSign && value > 0 ? '+₹' : '₹';
  return `${prefix}${formatted}`;
}

/**
 * Format INR into compact Indian units (Crores / Lakhs / exact Rupees) for KPIs & readability.
 */
export function formatINRCompact(value, options = {}) {
  if (!isFiniteNumber(value)) return 'N/A';
  const { showSign = false, forceUnit = null, decimals = null } = options;
  const isNegative = value < 0;
  const abs = Math.abs(value);
  const sign = isNegative ? '-' : showSign && value > 0 ? '+' : '';

  if (forceUnit === 'crores' || (!forceUnit && abs >= 1e7)) {
    const cr = abs / 1e7;
    const d = decimals !== null ? decimals : cr >= 100 ? 1 : 2;
    return `${sign}₹${cr.toFixed(d)} Cr`;
  }
  if (forceUnit === 'lakhs' || (!forceUnit && abs >= 1e5)) {
    const lk = abs / 1e5;
    const d = decimals !== null ? decimals : lk >= 100 ? 1 : 2;
    return `${sign}₹${lk.toFixed(d)} L`;
  }
  if (forceUnit === 'thousands') {
    const k = abs / 1e3;
    const d = decimals !== null ? decimals : 1;
    return `${sign}₹${k.toFixed(d)} K`;
  }
  // Authentic Indian convention: exact ₹ with en-IN commas for amounts under ₹1 lakh
  return `${sign}₹${new Intl.NumberFormat('en-IN', { maximumFractionDigits: 0 }).format(Math.round(abs))}`;
}

/**
 * Format INR specifically in Crores (numeric axis tick, e.g. ₹6.4 Cr).
 */
export function formatCroresTick(value) {
  if (!isFiniteNumber(value)) return '';
  const abs = Math.abs(value);
  const sign = value < 0 ? '-' : '';
  if (abs === 0) return '₹0';
  if (abs >= 1e7) {
    const cr = abs / 1e7;
    return `${sign}₹${cr % 1 === 0 ? cr.toFixed(0) : cr.toFixed(1)}Cr`;
  }
  if (abs >= 1e5) {
    const l = abs / 1e5;
    return `${sign}₹${l >= 10 ? l.toFixed(0) : l.toFixed(1)}L`;
  }
  return `${sign}₹${Math.round(abs / 1e3)}K`;
}

/**
 * Format percentage cleanly with optional explicit + sign.
 */
export function formatPercent(value, options = {}) {
  if (!isFiniteNumber(value)) return 'N/A';
  const { decimals = 1, showSign = false } = options;
  if (Math.abs(value) >= 1000) {
    const formatted = new Intl.NumberFormat('en-IN', {
      minimumFractionDigits: 0,
      maximumFractionDigits: 0,
    }).format(Math.abs(value));
    const sign = value < 0 ? '-' : showSign && value > 0 ? '+' : '';
    return `${sign}${formatted}%`;
  }
  const sign = value < 0 ? '-' : showSign && value > 0 ? '+' : '';
  return `${sign}${Math.abs(value).toFixed(decimals)}%`;
}

/**
 * Format ISO date string (YYYY-MM-DD) into readable Indian style (e.g. 29 Oct 2019).
 */
const MONTHS = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];

export function formatDisplayDate(isoDate) {
  if (!isoDate || typeof isoDate !== 'string') return 'Invalid date';
  const match = /^(\d{4})-(\d{2})-(\d{2})$/.exec(isoDate.trim());
  if (!match) return isoDate;
  const year = Number(match[1]);
  const monthIdx = Number(match[2]) - 1;
  const day = Number(match[3]);
  if (monthIdx < 0 || monthIdx > 11) return isoDate;
  return `${String(day).padStart(2, '0')} ${MONTHS[monthIdx]} ${year}`;
}

/**
 * Convert raw unit label into human-readable plural form.
 */
export function formatUnitLabel(unit) {
  if (!unit) return 'Unspecified';
  const map = {
    rupees: 'Rupees (₹)',
    thousands: 'Thousands (₹K)',
    lakhs: 'Lakhs (₹L)',
    crores: 'Crores (₹Cr)',
  };
  return map[unit] || unit;
}

/**
 * Format original raw value alongside its original declared unit (e.g. "6.38 crores").
 */
export function formatRawAmount(value, unit) {
  if (!isFiniteNumber(value)) return 'Missing';
  const formatted = new Intl.NumberFormat('en-IN', {
    maximumFractionDigits: 4,
  }).format(value);
  return unit ? `${formatted} ${unit}` : formatted;
}

/**
 * Indian Financial Year label helpers (April 1 - March 31).
 */
export function getFYStartYear(fy) {
  if (!fy || typeof fy !== 'string') return null;
  const match = /^(\d{4})-(\d{2}|\d{4})$/.exec(fy.trim());
  if (!match) return null;
  const start = Number(match[1]);
  const endPart = match[2].length === 2 ? Number(`${String(start).slice(0, 2)}${match[2]}`) : Number(match[2]);
  if (endPart !== start + 1) return null;
  return start;
}

export function makeFYLabel(startYear) {
  return `${startYear}-${String((startYear + 1) % 100).padStart(2, '0')}`;
}

export function getFYFromIsoDate(isoDate) {
  if (!isoDate || typeof isoDate !== 'string') return null;
  const match = /^(\d{4})-(\d{2})-(\d{2})$/.exec(isoDate);
  if (!match) return null;
  const year = Number(match[1]);
  const month = Number(match[2]);
  return makeFYLabel(month >= 4 ? year : year - 1);
}

/**
 * Parse numeric filing ID suffix for sequence anomaly comparisons (e.g. "S1190" -> 1190).
 */
export function extractFilingIdNumber(id) {
  if (typeof id !== 'string') return null;
  const match = /(\d+)$/.exec(id.trim());
  return match ? Number(match[1]) : null;
}

export function pluralize(count, singular, plural = `${singular}s`) {
  return `${count} ${count === 1 ? singular : plural}`;
}

