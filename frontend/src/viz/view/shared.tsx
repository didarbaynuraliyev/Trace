import { type ReactNode, type RefObject, useLayoutEffect, useRef, useState } from 'react';
import type { Mark, Scalar, Value } from '../types';

const FIXED: Record<string, number> = {
  i: 2, l: 1, left: 1, lo: 1, start: 1, slow: 1, low: 1,
  j: 3, r: 3, right: 3, hi: 3, end: 3, high: 3,
  mid: 4, fast: 4, k: 5, m: 5, p: 6, q: 5,
};

const MIN_SCALE = 0.6;

export function useElementWidth<T extends HTMLElement>(): [RefObject<T | null>, number] {
  const ref = useRef<T>(null);
  const [width, setWidth] = useState(0);
  useLayoutEffect(() => {
    const element = ref.current;
    if (!element) return;
    setWidth(element.clientWidth);
    const observer = new ResizeObserver(([entry]) => setWidth(entry.contentRect.width));
    observer.observe(element);
    return () => observer.disconnect();
  }, []);
  return [ref, width];
}

export function FitToWidth({ width, height, children }: { width: number; height: number; children: ReactNode }) {
  const [ref, available] = useElementWidth<HTMLDivElement>();
  const scale = available > 0 ? Math.max(MIN_SCALE, Math.min(1, available / width)) : 1;
  return (
    <div ref={ref} className="overflow-x-auto pb-1">
      <div style={{ width: width * scale, height: height * scale }}>
        <div className="relative origin-top-left" style={{ width, height, transform: scale < 1 ? `scale(${scale})` : undefined }}>
          {children}
        </div>
      </div>
    </div>
  );
}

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
      <header className="mb-1.5 flex flex-wrap items-baseline gap-x-2 gap-y-0.5 font-mono text-[11px] tracking-wide text-fg-3">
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
