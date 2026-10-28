import { useCallback, useRef, useState, type KeyboardEvent, type PointerEvent, type ReactNode } from 'react';
import { readStored, writeStored } from '../lib/storage';

export function SplitPane({
  direction,
  first,
  second,
  storageKey,
  initial = 50,
  min = 20,
  max = 80,
  label,
}: {
  direction: 'horizontal' | 'vertical';
  first: ReactNode;
  second: ReactNode;
  storageKey: string;
  initial?: number;
  min?: number;
  max?: number;
  label: string;
}) {
  const container = useRef<HTMLDivElement>(null);
  const [size, setSize] = useState(() => {
    const stored = Number(readStored(storageKey));
    return stored >= min && stored <= max ? stored : initial;
  });
  const horizontal = direction === 'horizontal';

  const commit = useCallback(
    (value: number) => {
      const clamped = Math.min(max, Math.max(min, value));
      setSize(clamped);
      writeStored(storageKey, String(Math.round(clamped)));
    },
    [max, min, storageKey],
  );

  const onPointerDown = (e: PointerEvent<HTMLDivElement>) => {
    e.currentTarget.setPointerCapture(e.pointerId);
  };

  const onPointerMove = (e: PointerEvent<HTMLDivElement>) => {
    if (!e.currentTarget.hasPointerCapture(e.pointerId) || !container.current) return;
    const rect = container.current.getBoundingClientRect();
    const ratio = horizontal ? (e.clientX - rect.left) / rect.width : (e.clientY - rect.top) / rect.height;
    commit(ratio * 100);
  };

  const onKeyDown = (e: KeyboardEvent<HTMLDivElement>) => {
    const step = e.shiftKey ? 10 : 2;
    const back = horizontal ? 'ArrowLeft' : 'ArrowUp';
    const forward = horizontal ? 'ArrowRight' : 'ArrowDown';
    if (e.key === back) commit(size - step);
    else if (e.key === forward) commit(size + step);
    else return;
    e.preventDefault();
  };

  return (
    <div
      ref={container}
      className={`flex min-h-0 min-w-0 flex-1 ${horizontal ? 'flex-col lg:flex-row' : 'flex-col'}`}
      style={{ ['--split' as string]: `${size}%` }}
    >
      <div
        className={`min-h-0 min-w-0 ${horizontal ? 'lg:basis-[var(--split)]' : 'basis-[var(--split)]'} flex shrink-0 grow-0 flex-col max-lg:basis-auto`}
      >
        {first}
      </div>
      <div
        role="separator"
        tabIndex={0}
        aria-label={label}
        aria-orientation={horizontal ? 'vertical' : 'horizontal'}
        aria-valuenow={Math.round(size)}
        aria-valuemin={min}
        aria-valuemax={max}
        onPointerDown={onPointerDown}
        onPointerMove={onPointerMove}
        onKeyDown={onKeyDown}
        className={`group relative z-10 shrink-0 touch-none ${
          horizontal ? 'hidden w-1.5 cursor-col-resize lg:block' : 'h-1.5 cursor-row-resize'
        }`}
      >
        <span
          className={`absolute rounded-full bg-line transition group-hover:bg-accent group-focus-visible:bg-accent ${
            horizontal ? 'inset-y-0 left-1/2 w-px -translate-x-1/2' : 'inset-x-0 top-1/2 h-px -translate-y-1/2'
          }`}
        />
      </div>
      <div className="flex min-h-0 min-w-0 flex-1 flex-col">{second}</div>
    </div>
  );
}
