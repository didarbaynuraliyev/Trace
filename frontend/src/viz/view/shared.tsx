import type { ReactNode } from 'react';
import type { Mark, Scalar, Value } from '../types';

const FIXED: Record<string, number> = {
  i: 2, l: 1, left: 1, lo: 1, start: 1, slow: 1, low: 1,
  j: 3, r: 3, right: 3, hi: 3, end: 3, high: 3,
  mid: 4, fast: 4, k: 5, m: 5, p: 6, q: 5,
};

export function pointerColor(name: string): string {
  let slot = FIXED[name];
  if (!slot) {
    let hash = 0;
    for (const ch of name) hash = (hash * 31 + ch.charCodeAt(0)) >>> 0;
    slot = (hash % 6) + 1;
  }
  return `var(--c-p${slot})`;
}

export function show(value: Value | undefined): string {
  if (value === undefined) return '';
  if (value === null) return 'null';
  if (Array.isArray(value)) return `[${value.map((v) => show(v)).join(', ')}]`;
  return String(value);
}

export function markOf<K extends string | number>(
  item: { marks: Partial<Record<K, Mark>>; sticky: Partial<Record<K, Mark>> },
  key: K,
): Mark | undefined {
  return item.marks[key] ?? item.sticky[key];
}

export function Panel({ label, meta, children, wide }: { label: string; meta?: ReactNode; children: ReactNode; wide?: boolean }) {
  return (
    <section className={`min-w-0 ${wide ? 'w-full' : ''}`} aria-label={label}>
      <header className="mb-1.5 flex items-baseline gap-2 font-mono text-[11px] tracking-wide text-fg-3">
        <span className="text-fg-2">{label}</span>
        {meta}
      </header>
      {children}
    </section>
  );
}

export function scalarWidth(values: readonly Scalar[], min: number, max: number): number {
  const longest = values.reduce<number>((m, v) => Math.max(m, show(v).length), 1);
  return Math.round(Math.min(max, Math.max(min, 14 + longest * 8.2)));
}
