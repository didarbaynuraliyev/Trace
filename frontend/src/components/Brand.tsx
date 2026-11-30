import { Link } from 'react-router-dom';

export const HONE_URL = 'http://localhost:5190';

export function HoneLink({ className = '' }: { className?: string }) {
  return (
    <a
      href={HONE_URL}
      title="Open Hone, the interview lessons"
      className={`inline-flex h-8 shrink-0 items-center rounded-md border border-line px-2.5 text-[13px] text-fg-2 hover:border-line-strong hover:text-fg ${className}`}
    >
      Hone
    </a>
  );
}

export function Mark({ size = 24 }: { size?: number }) {
  return (
    <svg width={size} height={size} viewBox="0 0 32 32" aria-hidden="true">
      <defs>
        <pattern id="trace-mark-hatch" width="5" height="5" patternUnits="userSpaceOnUse">
          <path d="M-1.25 1.25 1.25 -1.25M0 5 5 0M3.75 6.25 6.25 3.75" stroke="var(--c-write)" strokeWidth="1.25" />
        </pattern>
      </defs>
      <rect x="0.75" y="0.75" width="30.5" height="30.5" rx="6" fill="var(--c-panel-2)" stroke="var(--c-line-strong)" strokeWidth="1.5" />
      <path d="M6 22l6-6 4 4 9-10V26H6Z" fill="url(#trace-mark-hatch)" opacity="0.55" />
      <path d="M6 22l6-6 4 4 9-10" fill="none" stroke="var(--c-write)" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" />
      <rect x="22.5" y="7.5" width="5" height="5" rx="1" fill="var(--c-read)" />
    </svg>
  );
}

export function Logo({ compact = false }: { compact?: boolean }) {
  return (
    <Link to="/" className="-m-1 inline-flex shrink-0 items-center gap-2 rounded-md p-1 text-fg" aria-label="Trace home">
      <Mark />
      {!compact && <span className="font-serif text-[16px] font-semibold">Trace</span>}
    </Link>
  );
}
