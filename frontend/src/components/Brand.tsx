import { type KeyboardEvent, useEffect, useRef, useState } from 'react';
import { Link } from 'react-router-dom';
import { THEME_CHOICES, type Theme, type ThemeChoice, useTheme } from '../lib/theme';
import { Icon } from './Icon';
import { IconButton } from './ui';

export const HONE_URL = 'http://localhost:5190';

export function HoneLink({ className = '' }: { className?: string }) {
  return (
    <a
      href={HONE_URL}
      title="Open Hone, the interview lessons"
      className={`inline-flex h-8 shrink-0 items-center rounded-md px-2.5 text-[13px] text-fg-2 hover:bg-raised hover:text-fg ${className}`}
    >
      Hone
    </a>
  );
}

export function Logo({ compact = false }: { compact?: boolean }) {
  return (
    <Link to="/" className="-m-1 inline-flex shrink-0 items-center gap-2 rounded-md p-1 text-fg" aria-label="Trace home">
      <svg width="24" height="24" viewBox="0 0 32 32" aria-hidden="true">
        <rect width="32" height="32" rx="8" fill="var(--c-raised)" />
        <path d="M7 21l6-6 4 4 8-9" fill="none" stroke="var(--c-accent)" strokeWidth="3" strokeLinecap="round" strokeLinejoin="round" />
      </svg>
      {!compact && <span className="text-[15px] font-semibold tracking-tight">Trace</span>}
    </Link>
  );
}

function SwatchHalf({ theme }: { theme: Theme }) {
  return (
    <span data-theme={theme} className="flex flex-1 flex-col justify-center gap-1 bg-bg px-1.5">
      <span className="h-1 w-full max-w-6 rounded-full bg-fg-2" />
      <span className="h-1 w-2/3 max-w-4 rounded-full bg-accent" />
    </span>
  );
}

function Swatch({ choice }: { choice: ThemeChoice }) {
  return (
    <span className="flex h-8 w-11 shrink-0 overflow-hidden rounded-md border border-line-strong">
      {choice === 'auto' ? (
        <>
          <SwatchHalf theme="paper" />
          <SwatchHalf theme="dusk" />
        </>
      ) : (
        <SwatchHalf theme={choice} />
      )}
    </span>
  );
}

export function ThemeMenu() {
  const [theme, selected, select] = useTheme();
  const [open, setOpen] = useState(false);
  const root = useRef<HTMLDivElement>(null);

  const items = () => [...(root.current?.querySelectorAll<HTMLButtonElement>('[role="menuitemradio"]') ?? [])];
  const close = () => {
    setOpen(false);
    root.current?.querySelector<HTMLButtonElement>('[aria-haspopup]')?.focus();
  };

  useEffect(() => {
    if (!open) return;
    items().find((item) => item.getAttribute('aria-checked') === 'true')?.focus();
    const outside = (e: MouseEvent) => !root.current?.contains(e.target as Node) && setOpen(false);
    document.addEventListener('mousedown', outside);
    return () => document.removeEventListener('mousedown', outside);
  }, [open]);

  const onKeyDown = (e: KeyboardEvent<HTMLDivElement>) => {
    if (!open) return;
    if (e.key === 'Escape') return close();
    if (e.key !== 'ArrowDown' && e.key !== 'ArrowUp') return;
    e.preventDefault();
    const list = items();
    const at = list.indexOf(document.activeElement as HTMLButtonElement);
    list[(at + (e.key === 'ArrowDown' ? 1 : list.length - 1)) % list.length]?.focus();
  };

  return (
    <div ref={root} className="relative" onKeyDown={onKeyDown}>
      <IconButton
        icon={theme === 'paper' ? 'sun' : 'moon'}
        label="Color theme"
        aria-haspopup="menu"
        aria-expanded={open}
        onClick={() => setOpen((o) => !o)}
      />
      {open && (
        <div
          role="menu"
          aria-label="Color theme"
          className="absolute top-full right-0 z-50 mt-2 w-72 max-w-[calc(100vw-2rem)] rounded-lg border border-line bg-panel p-1 shadow-pop"
        >
          {THEME_CHOICES.map((c) => (
            <button
              key={c.id}
              type="button"
              role="menuitemradio"
              aria-checked={c.id === selected}
              onClick={() => {
                select(c.id);
                close();
              }}
              className="flex w-full items-center gap-3 rounded-md px-2.5 py-2 text-left transition hover:bg-raised focus-visible:bg-raised"
            >
              <Swatch choice={c.id} />
              <span className="min-w-0 flex-1">
                <span className="block text-[13px] font-medium text-fg">{c.label}</span>
                <span className="block text-xs leading-snug text-fg-3">{c.hint}</span>
              </span>
              {c.id === selected && <Icon name="check" size={14} className="shrink-0 text-accent" />}
            </button>
          ))}
        </div>
      )}
    </div>
  );
}
