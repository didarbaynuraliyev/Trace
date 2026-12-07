import { memo, useEffect, useMemo, useRef } from 'react';
import { tokenizeLine } from '../lib/highlight';
import { DEFAULT_LANGUAGE, type LanguageId } from '../lib/languages';

export const CodeView = memo(function CodeView({
  code,
  activeLine,
  errorLine,
  label = 'Code',
  language = DEFAULT_LANGUAGE,
}: {
  code: string;
  activeLine?: number | null;
  errorLine?: number | null;
  label?: string;
  language?: LanguageId;
}) {
  const lines = useMemo(() => code.replace(/\s+$/, '').split('\n').map((line) => tokenizeLine(line, language)), [code, language]);
  const container = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const row = container.current?.querySelector<HTMLElement>(`[data-line="${activeLine}"]`);
    if (!row || !container.current) return;
    const box = container.current.getBoundingClientRect();
    const r = row.getBoundingClientRect();
    if (r.top < box.top + 24 || r.bottom > box.bottom - 24) {
      const linesAbove = Math.round(box.height / 3 / row.offsetHeight);
      container.current.scrollTop = row.offsetTop - linesAbove * row.offsetHeight;
    }
  }, [activeLine]);

  return (
    <div
      ref={container}
      aria-label={label}
      className="relative h-full overflow-auto rounded-md border border-line bg-panel-2 py-2 font-mono text-code"
    >
      <pre className="min-w-max">
        {lines.map((tokens, index) => {
          const n = index + 1;
          const active = n === activeLine;
          const error = n === errorLine;
          return (
            <div
              key={n}
              data-line={n}
              aria-current={active ? 'step' : undefined}
              className={`flex pr-4 transition-colors duration-200 ${active ? 'bg-[var(--c-code-line)]' : ''} ${
                error ? 'bg-bad/15' : ''
              }`}
            >
              <span
                className={`w-10 shrink-0 select-none border-l-2 pr-3 text-right ${
                  active ? 'border-accent text-accent' : 'border-transparent text-fg-3/60'
                }`}
              >
                {n}
              </span>
              <code>
                {tokens.map((t, i) => (
                  <span key={i} className={t.kind === 'plain' ? undefined : `tok-${t.kind}`}>
                    {t.text}
                  </span>
                ))}
                {tokens.length === 0 && ' '}
              </code>
            </div>
          );
        })}
      </pre>
    </div>
  );
});
