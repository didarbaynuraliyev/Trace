import type { ButtonHTMLAttributes, ReactNode } from 'react';
import type { Difficulty, ProgressStatus } from '../api/types';
import { Icon, type IconName } from './Icon';

type Variant = 'primary' | 'secondary' | 'ghost' | 'success';

const VARIANTS: Record<Variant, string> = {
  primary: 'border-accent bg-accent font-semibold text-accent-ink hover:border-fg',
  success: 'border-found bg-found font-semibold text-accent-ink hover:border-fg',
  secondary: 'border-line-strong bg-raised font-semibold text-fg hover:border-fg-2',
  ghost: 'border-transparent text-fg-2 hover:bg-raised hover:text-fg',
};

export const buttonClass = (variant: Variant = 'secondary') =>
  `inline-flex min-h-10 items-center justify-center gap-2 rounded-md border px-4 text-sm disabled:cursor-default disabled:opacity-40 ${VARIANTS[variant]}`;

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
      className={`${buttonClass(variant)} ${className}`}
      {...rest}
    >
      {icon && <Icon name={icon} size={16} />}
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
      className={`inline-flex size-10 items-center justify-center rounded-md border border-transparent text-fg-2 enabled:hover:bg-raised enabled:hover:text-fg disabled:cursor-default disabled:opacity-40 ${className}`}
      {...rest}
    >
      <Icon name={icon} size={20} />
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
    <span className={`rounded-sm border border-current/35 px-1.5 text-xs font-medium capitalize ${DIFFICULTY[difficulty]} ${className}`}>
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
    <span role="status" className="inline-flex items-center gap-2 text-sm text-fg-3">
      <span className="size-4 animate-spin rounded-full border-2 border-line-strong border-t-accent" />
      {label}…
    </span>
  );
}

export function ErrorBox({ message, onRetry, retryLabel = 'Try again' }: { message: string; onRetry?: () => void; retryLabel?: string }) {
  return (
    <div role="alert" className="grid max-w-[37rem] justify-items-start gap-3 text-sm text-fg">
      <p>{message}</p>
      {onRetry && (
        <Button onClick={onRetry} icon="reset">
          {retryLabel}
        </Button>
      )}
    </div>
  );
}

export const CHOICE_GROUP = 'flex w-fit max-w-full flex-wrap gap-0.5 rounded-md border border-line bg-panel-2 p-[3px]';

export function Choice({ active, onClick, children }: { active: boolean; onClick: () => void; children: ReactNode }) {
  return (
    <button
      type="button"
      role="radio"
      aria-checked={active}
      onClick={onClick}
      className={`min-h-8 rounded-sm px-3 text-sm ${active ? 'bg-accent font-semibold text-accent-ink' : 'text-fg-2 hover:text-fg'}`}
    >
      {children}
    </button>
  );
}

export function Kbd({ children }: { children: ReactNode }) {
  return (
    <kbd className="rounded-sm border border-line px-1 font-mono text-xs text-fg-3">{children}</kbd>
  );
}
