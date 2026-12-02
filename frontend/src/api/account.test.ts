import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { csrfToken, fetchAccount, isSafeReturn, readMe, SIGN_IN_PATH, startAccount, underHone } from './account';

type Answers = Record<string, unknown>;

const answering = (answers: Answers) =>
  (async (input: RequestInfo | URL) => {
    const body = answers[String(input)];
    if (body === undefined) return new Response('<html>not here</html>', { status: 404 });
    return new Response(JSON.stringify(body), { status: 200 });
  }) as typeof fetch;

const SIGNED_OUT = { signedIn: false, id: null, email: null };
const ANA = { signedIn: true, id: 'ana', email: 'ana@example.com' };

function memoryStorage(): Storage {
  const items = new Map<string, string>();
  return {
    get length() {
      return items.size;
    },
    clear: () => items.clear(),
    getItem: (key) => items.get(key) ?? null,
    key: (index) => [...items.keys()][index] ?? null,
    removeItem: (key) => void items.delete(key),
    setItem: (key, value) => void items.set(key, value),
  };
}

describe('reading the account answer', () => {
  it('knows a signed-in account', () => {
    expect(readMe(ANA)).toEqual({ status: 'signed-in', account: { id: 'ana', email: 'ana@example.com' } });
  });

  it('knows a signed-out visitor', () => {
    expect(readMe(SIGNED_OUT)).toEqual({ status: 'signed-out' });
  });

  it('treats anything else as an unreachable server', async () => {
    const down = (async () => {
      throw new TypeError('connection refused');
    }) as typeof fetch;

    expect(readMe('<html>')).toEqual({ status: 'offline' });
    expect(await fetchAccount(down)).toEqual({ status: 'offline' });
  });

  it('asks the server under the /practice address', async () => {
    expect(await fetchAccount(answering({ '/practice/api/me': ANA }))).toMatchObject({ status: 'signed-in' });
    expect(SIGN_IN_PATH).toBe('/practice/oauth2/authorization/accounts');
  });
});

describe('starting the account', () => {
  beforeEach(() => {
    vi.stubGlobal('sessionStorage', memoryStorage());
    vi.stubGlobal('window', { location: { pathname: '/practice/p/two-sum', search: '?tab=notes', hash: '' } });
  });

  afterEach(() => {
    vi.unstubAllGlobals();
  });

  it('follows Hone into the same account when Hone is signed in and Practice is not', async () => {
    const go = vi.fn();

    const state = await startAccount({ fetcher: answering({ '/practice/api/me': SIGNED_OUT, '/api/me': ANA }), go });

    expect(go).toHaveBeenCalledWith(SIGN_IN_PATH);
    expect(state).toEqual({ status: 'checking' });
    expect(sessionStorage.getItem('trace.returnTo')).toBe('/p/two-sum?tab=notes');
  });

  it('follows Hone only once in a tab, so a failed sign-in cannot loop', async () => {
    const go = vi.fn();
    const fetcher = answering({ '/practice/api/me': SIGNED_OUT, '/api/me': ANA });

    await startAccount({ fetcher, go });
    const second = await startAccount({ fetcher, go });

    expect(go).toHaveBeenCalledTimes(1);
    expect(second).toEqual({ status: 'signed-out' });
  });

  it('does not follow Hone right after a sign-in that did not finish', async () => {
    const go = vi.fn();

    const state = await startAccount({ fetcher: answering({ '/practice/api/me': SIGNED_OUT, '/api/me': ANA }), go, failed: true });

    expect(go).not.toHaveBeenCalled();
    expect(state).toEqual({ status: 'signed-out' });
  });

  it('stays signed out when Hone is signed out too', async () => {
    const go = vi.fn();

    const state = await startAccount({ fetcher: answering({ '/practice/api/me': SIGNED_OUT, '/api/me': SIGNED_OUT }), go });

    expect(go).not.toHaveBeenCalled();
    expect(state).toEqual({ status: 'signed-out' });
    expect(underHone()).toBe(true);
  });

  it('knows when it runs on its own, without Hone in front', async () => {
    const go = vi.fn();

    const state = await startAccount({ fetcher: answering({ '/practice/api/me': SIGNED_OUT }), go });

    expect(go).not.toHaveBeenCalled();
    expect(state).toEqual({ status: 'signed-out' });
    expect(underHone()).toBe(false);
  });

  it('may follow Hone again after it was signed in', async () => {
    const go = vi.fn();

    await startAccount({ fetcher: answering({ '/practice/api/me': SIGNED_OUT, '/api/me': ANA }), go });
    await startAccount({ fetcher: answering({ '/practice/api/me': ANA, '/api/me': ANA }), go });
    await startAccount({ fetcher: answering({ '/practice/api/me': SIGNED_OUT, '/api/me': ANA }), go });

    expect(go).toHaveBeenCalledTimes(2);
  });
});

describe('the CSRF token', () => {
  it('is read from Trace’s own cookie only', () => {
    expect(csrfToken('HONE_XSRF=hone; TRACE_XSRF=a%2Fb')).toBe('a/b');
    expect(csrfToken('HONE_XSRF=hone')).toBe('');
  });
});

describe('the page to return to after sign-in', () => {
  it('is a path on this site and never another site', () => {
    expect(isSafeReturn('/p/two-sum')).toBe(true);
    expect(isSafeReturn('//evil.example')).toBe(false);
    expect(isSafeReturn('/\\evil.example')).toBe(false);
    expect(isSafeReturn('https://evil.example')).toBe(false);
    expect(isSafeReturn(null)).toBe(false);
  });
});
