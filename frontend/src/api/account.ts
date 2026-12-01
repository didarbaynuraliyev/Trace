import { useSyncExternalStore } from 'react';

export type Account = { id: string; email: string };
export type AccountState =
  | { status: 'checking' }
  | { status: 'offline' }
  | { status: 'signed-out'; failed?: boolean }
  | { status: 'signed-in'; account: Account };

export const SIGN_IN_PATH = '/oauth2/authorization/accounts';
export const SIGN_OUT_PATH = '/logout';

const CSRF_COOKIE = 'TRACE_XSRF';
const RETURN_KEY = 'trace.returnTo';

export function readMe(body: unknown): AccountState {
  if (typeof body !== 'object' || body === null) return { status: 'offline' };
  const { signedIn, id, email } = body as Record<string, unknown>;
  if (signedIn === true && typeof id === 'string' && typeof email === 'string') return { status: 'signed-in', account: { id, email } };
  return signedIn === false ? { status: 'signed-out' } : { status: 'offline' };
}

export async function fetchAccount(fetcher: typeof fetch = fetch): Promise<AccountState> {
  try {
    const response = await fetcher('/api/me', { cache: 'no-store' });
    if (!response.ok) return { status: 'offline' };
    return readMe(await response.json());
  } catch {
    return { status: 'offline' };
  }
}

export function csrfToken(cookies: string = document.cookie): string {
  const prefix = `${CSRF_COOKIE}=`;
  const cookie = cookies.split(/;\s*/).find((part) => part.startsWith(prefix));
  return cookie ? decodeURIComponent(cookie.slice(prefix.length)) : '';
}

export const isSafeReturn = (path: string | null): path is string => path !== null && /^\/(?![/\\])/.test(path);

export function rememberReturn(path: string): void {
  try {
    sessionStorage.setItem(RETURN_KEY, path);
  } catch {
    return;
  }
}

export function takeReturn(): string | null {
  try {
    const path = sessionStorage.getItem(RETURN_KEY);
    sessionStorage.removeItem(RETURN_KEY);
    return isSafeReturn(path) ? path : null;
  } catch {
    return null;
  }
}

const CHECKING: AccountState = { status: 'checking' };
let state: AccountState = CHECKING;
const listeners = new Set<() => void>();

export const accountState = () => state;

export function setAccountState(next: AccountState): void {
  state = next;
  listeners.forEach((listener) => listener());
}

export async function startAccount(fetcher: typeof fetch = fetch): Promise<AccountState> {
  const next = await fetchAccount(fetcher);
  setAccountState(next);
  return next;
}

function subscribe(listener: () => void) {
  listeners.add(listener);
  return () => {
    listeners.delete(listener);
  };
}

export const useAccount = () => useSyncExternalStore(subscribe, accountState, () => CHECKING);
