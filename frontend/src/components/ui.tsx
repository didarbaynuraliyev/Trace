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
  easy: 'text-easy',
  medium: 'text-medium',
  hard: 'text-hard',
};

export function DifficultyBadge({ difficulty, className = '' }: { difficulty: Difficulty; className?: string }) {
  return (
    <span className={`rounded-sm border border-current/35 px-1.5 text-[11px] font-medium capitalize ${DIFFICULTY[difficulty]} ${className}`}>
      {difficulty}
    </span>
  );
}

const STATUS_TITLE: Record<ProgressStatus, string> = { new: 'Not started', attempted: 'Attempted', solved: 'Solved' };

export function StatusIcon({ status, clean }: { status: ProgressStatus; clean?: boolean }) {
  const title = status === 'solved' && clean ? 'Solved without hints' : STATUS_TITLE[status];
  return (
    <span className={`status-square is-${status}${status === 'solved' && clean ? ' is-clean' : ''}`} title={title}>
      {status === 'solved' && <Icon name="check" size={11} />}
      <span className="sr-only">{title}</span>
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
    <div role="alert" className="rounded-md border border-bad/60 bg-panel p-4 text-sm text-fg">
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
      className={`h-7 rounded-md border px-3 text-xs transition ${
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
