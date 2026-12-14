import { composeSegmentedDate, parsePastedSegmentedDate } from '../segmented-date/state.js';

export type PickerCommitMode = 'defocus' | { debounce: number };
export type PickerMode = 'date' | 'time' | 'datetime';
export type TimePrecision = 'minute' | 'second';

export function normalizeDate(text: string): string | null {
  const parts = parsePastedSegmentedDate(text, 'day');
  if (!parts || parts.year === '0000') return null;
  const iso = composeSegmentedDate(parts, 'day');
  // Calendar math must not pass through the machine’s local time zone.
  const stamp = Date.parse(iso);
  return Number.isFinite(stamp) && new Date(stamp).toISOString().startsWith(iso) ? iso : null;
}

export function timeLimits(precision: TimePrecision) {
  return precision === 'second' ? [24, 60, 60] : [24, 60];
}

export function normalizeTime(text: string, precision: TimePrecision): string | null {
  const fields = text.normalize('NFKC').split(':');
  const limits = timeLimits(precision);
  if (fields.length !== limits.length || fields.some((s, i) => !/^\d{1,2}$/.test(s) || Number(s) >= limits[i])) return null;
  return fields.map(s => s.padStart(2, '0')).join(':');
}

export function normalizeValue(text: string, mode: PickerMode, precision: TimePrecision): string | null {
  const raw = text.trim().normalize('NFKC');
  if (!raw) return '';
  if (mode === 'date') return normalizeDate(raw);
  if (mode === 'time') return normalizeTime(raw, precision);
  const parts = raw.split(/[T ]/);
  if (parts.length !== 2) return null;
  const date = normalizeDate(parts[0]);
  const time = normalizeTime(parts[1], precision);
  return date && time ? `${date}T${time}` : null;
}

export function shiftDate(iso: string, days: number): string {
  const date = new Date(iso);
  date.setUTCDate(date.getUTCDate() + days);
  return date.toISOString().slice(0, 10);
}

export function shiftMonth(month: string, delta: number): string {
  const date = new Date(`${month}-01`);
  date.setUTCMonth(date.getUTCMonth() + delta);
  return date.toISOString().slice(0, 7);
}

export function monthDays(month: string) {
  const first = new Date(`${month}-01`);
  const last = new Date(first);
  last.setUTCMonth(last.getUTCMonth() + 1, 0);
  return { offset: first.getUTCDay(), count: last.getUTCDate() };
}
