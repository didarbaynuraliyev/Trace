import { useEffect, useState } from 'react';

const DUE_KEY = 'hone.reviewDue';

const pad = (value: number) => String(value).padStart(2, '0');

export const localDay = (date = new Date()) => `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())}`;

export function readDue(raw: string | null, day = localDay()): number {
  try {
    const value: unknown = JSON.parse(raw ?? 'null');
    if (typeof value !== 'object' || value === null) return 0;
    const { day: written, count } = value as Record<string, unknown>;
    return written === day && Number.isInteger(count) && (count as number) > 0 ? (count as number) : 0;
  } catch {
    return 0;
  }
}

function storedDue(): number {
  try {
    return readDue(localStorage.getItem(DUE_KEY));
  } catch {
    return 0;
  }
}

export function useHoneDue(): number {
  const [due, setDue] = useState(storedDue);
  useEffect(() => {
    const onStorage = (event: StorageEvent) => {
      if (event.key === null || event.key === DUE_KEY) setDue(storedDue());
    };
    window.addEventListener('storage', onStorage);
    return () => window.removeEventListener('storage', onStorage);
  }, []);
  return due;
}
