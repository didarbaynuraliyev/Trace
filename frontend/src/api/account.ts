import { useSyncExternalStore } from 'react';
import { BASE } from './paths';

export type Account = { id: string; email: string };
export type AccountState =
  | { status: 'checking' }
  | { status: 'offline' }
  | { status: 'signed-out'; failed?: boolean }
  | { status: 'signed-in'; account: Account };

export const SIGN_IN_PATH = `${BASE}/oauth2/authorization/accounts`;
export const SIGN_OUT_PATH = `${BASE}/logout`;

const ME_PATH = `${BASE}/api/me`;
const HONE_ME_PATH = '/api/me';
const HONE_SIGN_OUT_KEY = 'hone.signOut';
const CSRF_COOKIE = 'TRACE_XSRF';
const RETURN_KEY = 'trace.returnTo';
const FOLLOWED_KEY = 'trace.followedHone';

export function readMe(body: unknown): AccountState {
  if (typeof body !== 'object' || body === null) return { status: 'offline' };
  const { signedIn, id, email } = body as Record<string, unknown>;
  if (signedIn === true && typeof id === 'string' && typeof email === 'string') return { status: 'signed-in', account: { id, email } };
  return signedIn === false ? { status: 'signed-out' } : { status: 'offline' };
}

export async function fetchAccount(fetcher: typeof fetch = fetch, path = ME_PATH): Promise<AccountState> {
  try {
    const response = await fetcher(path, { cache: 'no-store' });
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

function session(action: (storage: Storage) => string | null | void): string | null {
  try {
    return action(sessionStorage) ?? null;
  } catch {
    return null;
  }
}

export function rememberReturn(path: string): void {
  session((storage) => storage.setItem(RETURN_KEY, path));
}

export function takeReturn(): string | null {
  const path = session((storage) => storage.getItem(RETURN_KEY));
  session((storage) => storage.removeItem(RETURN_KEY));
  return isSafeReturn(path) ? path : null;
}

function currentPath(): string {
  const { pathname, search, hash } = window.location;
  const inside = pathname.startsWith(BASE) ? pathname.slice(BASE.length) : pathname;
  return (inside.startsWith('/') ? inside : `/${inside}`) + search + hash;
}

function claimFollow(): boolean {
  if (session((storage) => storage.getItem(FOLLOWED_KEY)) !== null) return false;
  session((storage) => storage.setItem(FOLLOWED_KEY, '1'));
  return session((storage) => storage.getItem(FOLLOWED_KEY)) !== null;
}

const CHECKING: AccountState = { status: 'checking' };
let state: AccountState = CHECKING;
let honeInFront = false;
const listeners = new Set<() => void>();

export const accountState = () => state;
export const underHone = () => honeInFront;

export function setAccountState(next: AccountState): void {
  state = next;
  listeners.forEach((listener) => listener());
}

type StartOptions = { fetcher?: typeof fetch; go?: (url: string) => void; failed?: boolean };

export async function startAccount({ fetcher = fetch, go = (url) => window.location.assign(url), failed = false }: StartOptions = {}): Promise<AccountState> {
  const [own, hone] = await Promise.all([fetchAccount(fetcher), fetchAccount(fetcher, HONE_ME_PATH)]);
  honeInFront = hone.status === 'signed-in' || hone.status === 'signed-out';
  if (own.status === 'signed-in') session((storage) => storage.removeItem(FOLLOWED_KEY));
  if (own.status === 'signed-out' && hone.status === 'signed-in' && !failed && claimFollow()) {
    rememberReturn(currentPath());
    go(SIGN_IN_PATH);
    return state;
  }
  setAccountState(own);
  return own;
}

export function signOutThroughHone(go: (url: string) => void = (url) => window.location.assign(url)): void {
  session((storage) => storage.setItem(HONE_SIGN_OUT_KEY, '1'));
  go('/');
}

function subscribe(listener: () => void) {
  listeners.add(listener);
  return () => {
    listeners.delete(listener);
  };
}

export const useAccount = () => useSyncExternalStore(subscribe, accountState, () => CHECKING);
