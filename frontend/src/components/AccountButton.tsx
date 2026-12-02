import { useId, useRef, useState, type FormEvent } from 'react';
import { useLocation } from 'react-router-dom';
import { csrfToken, rememberReturn, SIGN_IN_PATH, SIGN_OUT_PATH, signOutThroughHone, underHone, useAccount, type Account } from '../api/account';
import { BAR_CONTROL } from './bar';

export function AccountButton() {
  const state = useAccount();
  if (state.status === 'signed-in') return <AccountMenu account={state.account} />;
  if (state.status === 'signed-out') return <SignInLink failed={state.failed === true} />;
  return null;
}

function SignInLink({ failed }: { failed: boolean }) {
  const { pathname, search, hash } = useLocation();
  return (
    <>
      {failed && (
        <span role="status" className="shrink-0 text-nav text-bad max-md:hidden">
          Sign-in did not finish
        </span>
      )}
      <a href={SIGN_IN_PATH} onClick={() => rememberReturn(pathname + search + hash)} className={BAR_CONTROL}>
        Sign in
      </a>
    </>
  );
}

function AccountMenu({ account }: { account: Account }) {
  const noteId = useId();
  const form = useRef<HTMLFormElement>(null);
  const token = useRef<HTMLInputElement>(null);
  const [leaving, setLeaving] = useState(false);

  const signOut = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    setLeaving(true);
    if (underHone()) return signOutThroughHone();
    if (token.current) token.current.value = csrfToken();
    form.current?.submit();
  };

  return (
    <>
      <button type="button" popoverTarget={noteId} aria-label={`Account, signed in as ${account.email}`} className={BAR_CONTROL}>
        <span aria-hidden="true" className="inline-grid size-[1.35rem] place-items-center rounded-sm border border-line-strong bg-raised text-letter font-semibold text-fg">
          {account.email.slice(0, 1).toUpperCase()}
        </span>
        <span className="max-md:hidden">Account</span>
      </button>
      <div
        id={noteId}
        popover="auto"
        className="m-0 w-[min(24rem,calc(100vw-2rem))] rounded-md border border-line-strong bg-panel-2 p-4 text-nav text-fg shadow-pop [inset:3.75rem_1.5rem_auto_auto] max-md:w-auto max-md:[inset:3.75rem_1rem_auto]"
      >
        <p>
          Signed in as <strong>{account.email}</strong>
        </p>
        <p className="mt-3">Your solved problems, code, notes and time are saved to this account, next to your lessons.</p>
        {underHone() && <p className="mt-3">Signing out here signs you out of the lessons too.</p>}
        <form ref={form} method="post" action={SIGN_OUT_PATH} onSubmit={signOut} className="mt-3">
          <input ref={token} type="hidden" name="_csrf" defaultValue="" />
          <button
            type="submit"
            disabled={leaving}
            className="inline-flex min-h-10 items-center rounded-md border border-line-strong bg-raised px-4 text-nav font-semibold text-fg hover:border-fg-2 disabled:opacity-60"
          >
            {leaving ? 'Signing out…' : 'Sign out'}
          </button>
        </form>
      </div>
    </>
  );
}
