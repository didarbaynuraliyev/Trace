import { useEffect } from 'react';
import { Link, useLocation } from 'react-router-dom';
import { HONE_URL } from '../api/paths';
import { useHoneDue } from '../lib/honeDue';
import { AccountButton } from './AccountButton';
import { BAR_CONTROL } from './bar';
import { Icon } from './Icon';

const TAB =
  'inline-flex min-h-[calc(2.25rem-6px)] shrink-0 items-center gap-2 rounded-sm px-3 text-sm text-fg-2 hover:text-fg max-md:px-2 aria-[current]:bg-raised aria-[current]:text-fg aria-[current]:shadow-[inset_0_0_0_1px_var(--c-line-strong)]';

const SEARCH_URL = `${HONE_URL}/?search=1`;

const isTyping = (target: EventTarget | null) =>
  target instanceof HTMLElement && (target.isContentEditable || ['INPUT', 'TEXTAREA', 'SELECT'].includes(target.tagName));

function useSearchShortcut() {
  useEffect(() => {
    const onKey = (event: KeyboardEvent) => {
      const command = event.key.toLowerCase() === 'k' && (event.metaKey || event.ctrlKey);
      const slash = event.key === '/' && !event.metaKey && !event.ctrlKey && !event.altKey;
      if ((!command && !slash) || isTyping(event.target)) return;
      event.preventDefault();
      window.location.assign(SEARCH_URL);
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, []);
}

export function PrepBar() {
  const { pathname } = useLocation();
  const due = useHoneDue();
  useSearchShortcut();
  return (
    <header className="sticky top-0 z-20 flex shrink-0 items-center gap-6 border-b border-line bg-bg px-6 py-2 max-md:gap-3 max-md:px-4">
      <a href={`${HONE_URL}/`} className="inline-flex shrink-0 items-center gap-2 font-serif text-lg font-semibold tracking-[-0.01em] text-fg">
        <HoneMark />
        <span className="max-md:sr-only">Hone</span>
      </a>
      <nav aria-label="Hone" className="flex min-w-0 shrink-0 items-center gap-0.5 overflow-x-auto max-md:shrink rounded-md border border-line p-0.5">
        <a href={`${HONE_URL}/`} className={TAB}>
          Today
        </a>
        <a href={`${HONE_URL}/lessons`} className={TAB}>
          Lessons
        </a>
        <Link to="/" aria-current={pathname === '/' ? 'page' : 'true'} className={TAB}>
          Practice
        </Link>
        <a href={`${HONE_URL}/review`} aria-label={due > 0 ? `Review, ${due} due` : 'Review'} className={TAB}>
          Review
          {due > 0 && (
            <span className="min-w-[1.4rem] rounded-sm bg-signal px-1 text-center leading-[1.62] font-semibold tabular-nums text-accent-ink">{due}</span>
          )}
        </a>
      </nav>
      <a href={SEARCH_URL} aria-label="Search" aria-keyshortcuts="/ Control+K Meta+K" className={`ml-auto ${BAR_CONTROL}`}>
        <Icon name="search" size={20} />
        <span className="max-md:hidden">Search</span>
        <kbd className="rounded-sm border border-line px-1 font-mono text-xs leading-[1.62] text-fg-3 max-md:hidden">/</kbd>
      </a>
      <AccountButton />
    </header>
  );
}

function HoneMark() {
  return (
    <svg viewBox="0 0 32 32" aria-hidden="true" className="size-[1.7rem]">
      <defs>
        <pattern id="hone-mark-write" width="8.49" height="8.49" patternUnits="userSpaceOnUse">
          <path d="M-2.12 2.12 2.12 -2.12M0 8.49 8.49 0M6.36 10.61 10.61 6.36" stroke="var(--c-write)" strokeWidth="1.5" />
        </pattern>
        <pattern id="hone-mark-read" width="8.49" height="8.49" patternUnits="userSpaceOnUse">
          <path d="M-2.12 6.36 2.12 10.61M0 0 8.49 8.49M6.36 -2.12 10.61 2.12" stroke="var(--c-read)" strokeWidth="1.5" />
        </pattern>
      </defs>
      <rect x="1" y="1" width="20" height="20" rx="4" fill="url(#hone-mark-write)" stroke="var(--c-write)" strokeWidth="1.5" />
      <rect x="11" y="11" width="20" height="20" rx="4" fill="url(#hone-mark-read)" stroke="var(--c-read)" strokeWidth="1.5" />
    </svg>
  );
}
