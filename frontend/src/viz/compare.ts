const EPSILON = 1e-5;

export type CompareMode = 'exact' | 'unordered' | 'unordered-deep';

export function normalize(value: unknown, mode: string | undefined): unknown {
  if (mode === 'unordered' && Array.isArray(value)) return sorted([...value]);
  if (mode === 'unordered-deep') return deepSorted(value);
  return value;
}

export function matches(expected: unknown, actual: unknown, mode: string | undefined): boolean {
  return deepEqual(normalize(expected, mode), normalize(actual, mode));
}

function deepSorted(value: unknown): unknown {
  return Array.isArray(value) ? sorted(value.map(deepSorted)) : value;
}

function sorted(values: unknown[]): unknown[] {
  return values.sort((a, b) => JSON.stringify(a).localeCompare(JSON.stringify(b)));
}

function deepEqual(a: unknown, b: unknown): boolean {
  if (a === null || b === null || a === undefined || b === undefined) return a === b;
  if (typeof a === 'number' && typeof b === 'number') {
    if (Number.isInteger(a) && Number.isInteger(b)) return a === b;
    return Math.abs(a - b) <= EPSILON * Math.max(1, Math.abs(a));
  }
  if (Array.isArray(a) && Array.isArray(b)) return a.length === b.length && a.every((x, i) => deepEqual(x, b[i]));
  if (typeof a === 'object' && typeof b === 'object') {
    const ka = Object.keys(a as object);
    const kb = Object.keys(b as object);
    if (ka.length !== kb.length) return false;
    return ka.every((k) => deepEqual((a as Record<string, unknown>)[k], (b as Record<string, unknown>)[k]));
  }
  return a === b;
}
