import { useEffect, useMemo, useRef } from 'react';
import { IconButton } from '../components/ui';
import { autoFrames } from '../viz/auto';
import { Player } from '../viz/view/Player';
import type { TraceRun } from './useSession';

export function TraceModal({ trace, onClose }: { trace: TraceRun; onClose: () => void }) {
  const frames = useMemo(() => autoFrames(trace.result.steps ?? []), [trace]);
  const dialog = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const previous = document.activeElement as HTMLElement | null;
    dialog.current?.focus();
    const onKey = (e: KeyboardEvent) => e.key === 'Escape' && onClose();
    window.addEventListener('keydown', onKey);
    return () => {
      window.removeEventListener('keydown', onKey);
      previous?.focus();
    };
  }, [onClose]);

  const r = trace.result;
  const footer = [
    r.status === 'truncated' ? r.message : null,
    r.error ? `Error: ${r.error}` : null,
    r.stdout ? `Printed: ${r.stdout.trim().slice(0, 300)}` : null,
  ]
    .filter(Boolean)
    .join(' · ');

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 p-3 backdrop-blur-sm" onMouseDown={onClose}>
      <div
        ref={dialog}
        role="dialog"
        aria-modal="true"
        aria-labelledby="trace-title"
        tabIndex={-1}
        onMouseDown={(e) => e.stopPropagation()}
        className="flex max-h-[92vh] w-[min(1280px,96vw)] flex-col overflow-hidden rounded-2xl border border-line bg-bg shadow-[var(--shadow-pop)] outline-none"
      >
        <header className="flex items-center gap-3 border-b border-line px-5 py-3">
          <h2 id="trace-title" className="flex-1 text-sm font-semibold">
            Your code, step by step <span className="font-normal text-fg-3">· {trace.label}</span>
          </h2>
          <IconButton icon="x" label="Close" onClick={onClose} />
        </header>
        <div className="overflow-auto p-5 [--dock-skirt:var(--c-bg)]">
          <Player frames={frames} code={trace.code} errorLine={r.errorLine} footer={footer || undefined} title="Trace of your code" />
        </div>
      </div>
    </div>
  );
}
