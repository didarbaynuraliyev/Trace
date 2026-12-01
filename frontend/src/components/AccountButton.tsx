import { useId, useRef, useState, type FormEvent } from 'react';
import { useLocation } from 'react-router-dom';
import { csrfToken, rememberReturn, SIGN_IN_PATH, SIGN_OUT_PATH, useAccount, type Account } from '../api/account';

const CHIP =
  'inline-flex h-8 shrink-0 items-center gap-1.5 rounded-md border border-line px-2.5 text-[13px] text-fg-2 hover:border-line-strong hover:text-fg disabled:opacity-60';

export function AccountButton({ className = '' }: { className?: string }) {
  const state = useAccount();
  if (state.status === 'signed-in') return <AccountMenu account={state.account} className={className} />;
  if (state.status === 'signed-out') return <SignInLink failed={state.failed === true} className={className} />;
  return null;
}

function SignInLink({ failed, className }: { failed: boolean; className: string }) {
  const { pathname, search, hash } = useLocation();
  return (
    <>
      {failed && (
        <span role="status" className="text-[13px] text-bad max-sm:hidden">
          Sign-in did not finish
        </span>
      )}
      <a href={SIGN_IN_PATH} onClick={() => rememberReturn(pathname + search + hash)} className={`${CHIP} ${className}`}>
        Sign in
      </a>
    </>
  );
}

function AccountMenu({ account, className }: { account: Account; className: string }) {
  const noteId = useId();
  const form = useRef<HTMLFormElement>(null);
  const token = useRef<HTMLInputElement>(null);
  const [leaving, setLeaving] = useState(false);

  const signOut = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    setLeaving(true);
    if (token.current) token.current.value = csrfToken();
    form.current?.submit();
  };

  return (
    <>
      <button type="button" popoverTarget={noteId} aria-label={`Account, signed in as ${account.email}`} className={`${CHIP} ${className}`}>
        <span aria-hidden="true" className="inline-grid size-5 place-items-center rounded border border-line-strong bg-raised text-[11px] font-semibold text-fg">
          {account.email.slice(0, 1).toUpperCase()}
        </span>
        <span className="max-sm:hidden">Account</span>
      </button>
      <div
        id={noteId}
        popover="auto"
        className="m-0 w-[min(22rem,calc(100vw-2rem))] rounded-lg border border-line-strong bg-panel p-4 text-[13px] text-fg shadow-pop [inset:3.5rem_1rem_auto_auto]"
      >
        <p>
          Signed in as <strong>{account.email}</strong>
        </p>
        <p className="mt-2 text-fg-2">Your solved problems, code, notes and time are saved to this account. The same account signs you in to Hone.</p>
        <form ref={form} method="post" action={SIGN_OUT_PATH} onSubmit={signOut} className="mt-3">
          <input ref={token} type="hidden" name="_csrf" defaultValue="" />
          <button type="submit" disabled={leaving} className={CHIP}>
            {leaving ? 'Signing out…' : 'Sign out'}
          </button>
        </form>
      </div>
    </>
  );
}
