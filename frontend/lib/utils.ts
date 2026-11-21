import { type ClassValue, clsx } from 'clsx';
import { twMerge } from 'tailwind-merge';

export function cn(...inputs: ClassValue[]) {
  return twMerge(clsx(inputs));
}

/**
 * Renders exact minor-unit amounts (returned by the backend as strings, see
 * backend `serializeBigInts`) as a formatted currency string. The frontend
 * NEVER performs financial math - it only formats numbers the backend has
 * already computed exactly (PRD section 5 "Financial calculations must
 * never depend on browser-side arithmetic").
 */
export function formatMinorAmount(amountMinor: string | number, currency = 'INR'): string {
  const minorExponent = currency === 'INR' ? 2 : 2;
  const value = Number(amountMinor) / 10 ** minorExponent;
  return new Intl.NumberFormat('en-IN', {
    style: 'currency',
    currency,
    maximumFractionDigits: 2,
  }).format(value);
}

export function formatDate(iso: string | Date | null | undefined): string {
  if (!iso) return '—';
  try {
    const date = typeof iso === 'string' ? new Date(iso) : iso;
    if (isNaN(date.getTime())) return '—';
    return new Intl.DateTimeFormat('en-IN', {
      day: '2-digit',
      month: 'short',
      year: 'numeric',
    }).format(date);
  } catch {
    return '—';
  }
}

export function formatRelativeTime(iso: string | Date | null | undefined): string {
  if (!iso) return '—';
  try {
    const date = typeof iso === 'string' ? new Date(iso) : iso;
    if (isNaN(date.getTime())) return '—';
    const diffMs = date.getTime() - Date.now();
    const diffMinutes = Math.round(diffMs / 60000);
    const rtf = new Intl.RelativeTimeFormat('en', { numeric: 'auto' });
    if (Math.abs(diffMinutes) < 60) return rtf.format(diffMinutes, 'minute');
    const diffHours = Math.round(diffMinutes / 60);
    if (Math.abs(diffHours) < 24) return rtf.format(diffHours, 'hour');
    const diffDays = Math.round(diffHours / 24);
    return rtf.format(diffDays, 'day');
  } catch {
    return '—';
  }
}
