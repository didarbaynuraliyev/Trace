import { describe, expect, it } from 'vitest';
import { csrfToken, fetchAccount, isSafeReturn, readMe } from './account';

describe('reading the account answer', () => {
  it('knows a signed-in account', () => {
    expect(readMe({ signedIn: true, id: 'ana', email: 'ana@example.com' })).toEqual({ status: 'signed-in', account: { id: 'ana', email: 'ana@example.com' } });
  });

  it('knows a signed-out visitor', () => {
    expect(readMe({ signedIn: false, id: null, email: null })).toEqual({ status: 'signed-out' });
  });

  it('treats anything else as an unreachable server', async () => {
    const down = (async () => {
      throw new TypeError('connection refused');
    }) as typeof fetch;

    expect(readMe('<html>')).toEqual({ status: 'offline' });
    expect(await fetchAccount(down)).toEqual({ status: 'offline' });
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
