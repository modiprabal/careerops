import type { DateDisplayFormat } from '../domain/types';

const MONTHS = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];

function formatSingleDate(token: string, format: DateDisplayFormat): string {
  const clean = token.trim();
  if (!clean || /^(present|current)$/i.test(clean)) return clean ? 'Present' : '';

  const numeric = clean.match(/^(0?[1-9]|1[0-2])\/(\d{4})$/);
  if (numeric) {
    const m = parseInt(numeric[1], 10);
    const y = numeric[2];
    if (format === 'YYYY') return y;
    if (format === 'Mon YYYY') return `${MONTHS[m - 1]} ${y}`;
    return `${String(m).padStart(2, '0')}/${y}`;
  }

  const named = clean.match(/^([A-Za-z]{3,9})\s+(\d{4})$/);
  if (named) {
    const idx = MONTHS.findIndex((m) => named[1].toLowerCase().startsWith(m.toLowerCase()));
    const y = named[2];
    if (idx !== -1) {
      if (format === 'YYYY') return y;
      if (format === 'Mon YYYY') return `${MONTHS[idx]} ${y}`;
      return `${String(idx + 1).padStart(2, '0')}/${y}`;
    }
  }

  const yearOnly = clean.match(/^(\d{4})$/);
  if (yearOnly) return yearOnly[1];

  return clean;
}

export function formatDateRange(raw: string, format: DateDisplayFormat = 'MM/YYYY'): string {
  if (!raw.trim()) return '';
  const parts = raw.split(/\s*[-–]\s*/);
  if (parts.length !== 2) return formatSingleDate(raw, format);
  return `${formatSingleDate(parts[0], format)} - ${formatSingleDate(parts[1], format)}`;
}
