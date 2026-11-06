import type { ButtonHTMLAttributes, ReactNode } from 'react';
import type { Difficulty, ProgressStatus } from '../api/types';
import { Icon, type IconName } from './Icon';

type Variant = 'primary' | 'secondary' | 'ghost' | 'success';

const VARIANTS: Record<Variant, string> = {
  primary: 'bg-accent text-accent-ink hover:brightness-110 font-semibold',
  success: 'bg-found text-accent-ink hover:brightness-110 font-semibold',
  secondary: 'bg-raised text-fg border border-line hover:border-line-strong',
  ghost: 'text-fg-2 hover:text-fg hover:bg-raised',
};

export function Button({
  variant = 'secondary',
  icon,
  children,
  className = '',
  ...rest
}: ButtonHTMLAttributes<HTMLButtonElement> & { variant?: Variant; icon?: IconName; children?: ReactNode }) {
  return (
    <button
      type="button"
      className={`inline-flex h-8 items-center gap-1.5 rounded-md px-3 text-[13px] transition disabled:cursor-not-allowed disabled:opacity-50 ${VARIANTS[variant]} ${className}`}
      {...rest}
    >
      {icon && <Icon name={icon} size={15} />}
      {children}
    </button>
  );
}

export function IconButton({
  icon,
  label,
  className = '',
  ...rest
}: ButtonHTMLAttributes<HTMLButtonElement> & { icon: IconName; label: string }) {
  return (
    <button
      type="button"
      aria-label={label}
      title={label}
      className={`inline-flex size-8 items-center justify-center rounded-md text-fg-2 transition hover:bg-raised hover:text-fg disabled:opacity-40 ${className}`}
      {...rest}
    >
      <Icon name={icon} size={16} />
    </button>
  );
}

const DIFFICULTY: Record<Difficulty, string> = {
  easy: 'text-easy bg-easy/10',
  medium: 'text-medium bg-medium/10',
  hard: 'text-hard bg-hard/10',
};

export function DifficultyBadge({ difficulty, className = '' }: { difficulty: Difficulty; className?: string }) {
  return (
    <span className={`rounded-full px-2 py-0.5 text-[11px] font-semibold tracking-wide capitalize ${DIFFICULTY[difficulty]} ${className}`}>
      {difficulty}
    </span>
  );
}

export function StatusIcon({ status, clean }: { status: ProgressStatus; clean?: boolean }) {
  if (status === 'solved') {
    return (
      <span
        className={`inline-flex size-[18px] items-center justify-center rounded-full ${clean ? 'bg-found text-accent-ink' : 'bg-found/20 text-found'}`}
        title={clean ? 'Solved without hints' : 'Solved'}
      >
        <Icon name="check" size={12} />
        <span className="sr-only">{clean ? 'Solved without hints' : 'Solved'}</span>
      </span>
    );
  }
  if (status === 'attempted') {
    return (
      <span className="inline-flex size-[18px] items-center justify-center" title="Attempted">
        <span className="size-2.5 rounded-full border-2 border-medium" />
        <span className="sr-only">Attempted</span>
      </span>
    );
  }
  return (
    <span className="inline-flex size-[18px] items-center justify-center" title="Not started">
      <span className="size-2.5 rounded-full border border-line-strong" />
      <span className="sr-only">Not started</span>
    </span>
  );
}

export function Spinner({ label = 'Loading' }: { label?: string }) {
  return (
    <span role="status" className="inline-flex items-center gap-2 text-fg-3 text-sm">
      <span className="size-4 animate-spin rounded-full border-2 border-line-strong border-t-accent" />
      {label}
    </span>
  );
}

export function ErrorBox({ message, onRetry }: { message: string; onRetry?: () => void }) {
  return (
    <div role="alert" className="rounded-lg border border-bad/40 bg-bad/10 p-4 text-sm text-fg">
      <p className="font-medium text-bad">Something went wrong</p>
      <p className="mt-1 text-fg-2">{message}</p>
      {onRetry && (
        <Button className="mt-3" onClick={onRetry} icon="reset">
          Try again
        </Button>
      )}
    </div>
  );
}

export function Choice({ active, onClick, children }: { active: boolean; onClick: () => void; children: ReactNode }) {
  return (
    <button
      type="button"
      role="radio"
      aria-checked={active}
      onClick={onClick}
      className={`h-7 rounded-full border px-3 text-xs transition ${
        active ? 'border-accent bg-accent-soft text-fg' : 'border-line text-fg-2 hover:border-line-strong'
      }`}
    >
      {children}
    </button>
  );
}

export function Kbd({ children }: { children: ReactNode }) {
  return (
    <kbd className="rounded border border-line bg-panel-2 px-1 font-mono text-[10px] text-fg-3">{children}</kbd>
  );
}
