import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { accountState, setAccountState } from './account';
import { ACCOUNT_HEADER, api, ApiError } from './client';

const SESSION_ENDED = 'Your session ended. Sign in again to save this.';
const ANA = { status: 'signed-in', account: { id: 'ana', email: 'ana@example.com' } } as const;

type Sent = { path: string; headers: Record<string, string> };

function answering(status: number, body: unknown): Sent[] {
  const sent: Sent[] = [];
  vi.stubGlobal('fetch', async (input: string, init: RequestInit = {}) => {
    sent.push({ path: String(input), headers: (init.headers ?? {}) as Record<string, string> });
    return { ok: status < 400, status, json: async () => body };
  });
  return sent;
}

beforeEach(() => {
  vi.stubGlobal('document', { cookie: 'TRACE_XSRF=token' });
});

afterEach(() => {
  vi.unstubAllGlobals();
});

describe('naming the account on writes', () => {
  it('names the account the page believes is signed in', async () => {
    setAccountState(ANA);
    const sent = answering(200, {});

    await api.submit('two-sum', 'class Solution {}');

    expect(sent[0].headers[ACCOUNT_HEADER]).toBe('ana');
    expect(sent[0].headers['X-XSRF-TOKEN']).toBe('token');
  });

  it('names no account on reads', async () => {
    setAccountState(ANA);
    const sent = answering(200, {});

    await api.progress('two-sum');

    expect(sent[0].headers[ACCOUNT_HEADER]).toBeUndefined();
  });

  it('names no account for a signed-out visitor', async () => {
    setAccountState({ status: 'signed-out' });
    const sent = answering(200, {});

    await api.submit('two-sum', 'class Solution {}');

    expect(sent[0].headers[ACCOUNT_HEADER]).toBeUndefined();
  });
});

describe('a session that ended on the server', () => {
  it('switches the page to signed out and passes on the reason', async () => {
    setAccountState(ANA);
    answering(401, { error: 'session_ended', message: SESSION_ENDED });

    const failure = await api.submit('two-sum', 'class Solution {}').catch((e: unknown) => e);

    expect(failure).toBeInstanceOf(ApiError);
    expect((failure as ApiError).message).toBe(SESSION_ENDED);
    expect(accountState().status).toBe('signed-out');
  });
});
