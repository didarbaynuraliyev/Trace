import type { Json } from '../api/types';

export function formatJson(value: Json | undefined, limit = 400): string {
  if (value === undefined) return '';
  const text = JSON.stringify(value)?.replace(/,(?=\S)/g, ', ') ?? 'null';
  return text.length > limit ? `${text.slice(0, limit)}…` : text;
}

export function formatDuration(totalSeconds: number): string {
  const s = Math.max(0, Math.floor(totalSeconds));
  const h = Math.floor(s / 3600);
  const m = Math.floor((s % 3600) / 60);
  const sec = s % 60;
  const pad = (n: number) => String(n).padStart(2, '0');
  return h > 0 ? `${h}:${pad(m)}:${pad(sec)}` : `${pad(m)}:${pad(sec)}`;
}

export function formatHours(totalSeconds: number): string {
  const hours = totalSeconds / 3600;
  if (hours >= 1) return `${hours.toFixed(1)} h`;
  return `${Math.round(totalSeconds / 60)} min`;
}

const WHEN = new Intl.DateTimeFormat(undefined, { month: 'short', day: 'numeric', hour: 'numeric', minute: '2-digit' });

export function formatWhen(iso: string): string {
  const date = new Date(iso);
  return Number.isNaN(date.getTime()) ? iso : WHEN.format(date);
}

export const STATUS_LABEL: Record<string, string> = {
  accepted: 'Accepted',
  passed: 'Passed',
  wrong_answer: 'Wrong Answer',
  time_limit: 'Time Limit Exceeded',
  runtime_error: 'Runtime Error',
  compile_error: 'Compile Error',
  signature_error: 'Signature Mismatch',
  invalid_input: 'Invalid Input',
  internal_error: 'Runner Error',
  skipped: 'Skipped',
};

export const PROJECT_STATUS_LABEL: Record<string, string> = {
  ...STATUS_LABEL,
  wrong_answer: 'Tests Failed',
  runtime_error: 'Exception Thrown',
};

export function isGood(status: string): boolean {
  return status === 'accepted' || status === 'passed';
}
