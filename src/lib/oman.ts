import { PaymentMethod, PaymentStatus } from '../types/autocare';

export const CURRENCY_CODE = 'OMR';
export const CURRENCY_SYMBOL = 'ر.ع.';
export const OMR_DECIMALS = 3;
export const OMR_BAISA_MULTIPLIER = 1000;
export const OMAN_TIMEZONE = 'Asia/Muscat';
export const OMAN_PHONE_PLACEHOLDER = '+968 9123 4567';

export function roundOMR(amount: number): number {
  if (!Number.isFinite(amount)) return 0;
  return Math.round((amount + Number.EPSILON) * OMR_BAISA_MULTIPLIER) / OMR_BAISA_MULTIPLIER;
}

export function formatOMR(amount: number, includeArabicSymbol = false): string {
  const rounded = roundOMR(amount);
  const formatted = rounded.toLocaleString('en-US', {
    minimumFractionDigits: OMR_DECIMALS,
    maximumFractionDigits: OMR_DECIMALS,
  });
  return includeArabicSymbol ? `${formatted} ${CURRENCY_CODE} (${CURRENCY_SYMBOL})` : `${formatted} ${CURRENCY_CODE}`;
}

export function isValidOmanPhone(raw?: string | null): boolean {
  if (!raw || !raw.trim()) return true; // optional fields handled separately
  const digits = raw.replace(/[\s\-()]/g, '');
  return /^(?:\+968|00968|968)?[279]\d{7}$/.test(digits);
}

export function normalizeOmanPhone(raw?: string | null): string {
  if (!raw) return '';
  const trimmed = raw.trim();
  if (!trimmed) return '';
  const digits = trimmed.replace(/[\s\-()]/g, '');
  const localMatch = digits.match(/^(?:\+968|00968|968)?([279]\d{7})$/);
  if (!localMatch) return trimmed;
  const local = localMatch[1];
  return `+968 ${local.slice(0, 4)} ${local.slice(4)}`;
}

export function formatOmanDate(input: string | Date): string {
  const date =
    typeof input === 'string'
      ? /^\d{4}-\d{2}-\d{2}$/.test(input)
        ? new Date(`${input}T12:00:00+04:00`)
        : new Date(input)
      : input;
  if (Number.isNaN(date.getTime())) return String(input);
  return new Intl.DateTimeFormat('en-GB', {
    timeZone: OMAN_TIMEZONE,
    day: '2-digit',
    month: 'short',
    year: 'numeric',
  }).format(date);
}

export function formatOmanDateTime(input: string | Date): string {
  const date = typeof input === 'string' ? new Date(input) : input;
  if (Number.isNaN(date.getTime())) return String(input);
  return new Intl.DateTimeFormat('en-GB', {
    timeZone: OMAN_TIMEZONE,
    day: '2-digit',
    month: 'short',
    year: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
    hour12: false,
  }).format(date);
}

export function getTodayOmanIso(now = new Date()): string {
  const parts = new Intl.DateTimeFormat('en-CA', {
    timeZone: OMAN_TIMEZONE,
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
  }).formatToParts(now);
  const year = parts.find((p) => p.type === 'year')?.value || '2026';
  const month = parts.find((p) => p.type === 'month')?.value || '01';
  const day = parts.find((p) => p.type === 'day')?.value || '01';
  return `${year}-${month}-${day}`;
}

export function getNextOmanBusinessIso(now = new Date()): string {
  const todayStr = getTodayOmanIso(now);
  const d = new Date(`${todayStr}T12:00:00+04:00`);
  d.setUTCDate(d.getUTCDate() + 1);
  // Oman workshop weekly closure is Friday (5)
  if (d.getUTCDay() === 5) {
    d.setUTCDate(d.getUTCDate() + 1);
  }
  return d.toISOString().slice(0, 10);
}

export function formatPaymentMethod(method: PaymentMethod): string {
  return method === 'cash' ? 'Pay at Workshop (Cash / POS)' : 'Online Card Payment';
}

export function formatPaymentStatus(status: PaymentStatus | string): {
  label: string;
  tone: 'emerald' | 'amber' | 'rose' | 'slate';
} {
  switch (status) {
    case 'paid':
      return { label: 'Paid', tone: 'emerald' };
    case 'pending':
      return { label: 'Pending Settlement', tone: 'amber' };
    case 'failed':
      return { label: 'Failed', tone: 'rose' };
    case 'refunded':
      return { label: 'Refunded', tone: 'slate' };
    case 'requires_configuration':
      // Graceful human-friendly display for any legacy records
      return { label: 'Pay at Workshop', tone: 'amber' };
    default:
      return { label: 'Pending', tone: 'amber' };
  }
}

export function formatUserRoleLabel(role: string): string {
  if (role === 'employee' || role === 'mechanic' || role === 'admin' || role === 'service_manager') {
    return 'Employee';
  }
  return 'Customer';
}

export function formatClosedDaysLabel(closedDays?: number[]): string {
  if (!closedDays || closedDays.length === 0) return 'Open 7 Days';
  const names = ['Sundays', 'Mondays', 'Tuesdays', 'Wednesdays', 'Thursdays', 'Fridays', 'Saturdays'];
  return `Closed ${closedDays.map((d) => names[d] || '').filter(Boolean).join(', ')}`;
}
