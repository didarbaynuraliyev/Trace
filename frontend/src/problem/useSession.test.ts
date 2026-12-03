import { act } from 'react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { accountState, setAccountState } from '../api/account';
import type { JudgeResult, ProblemDetail, Progress } from '../api/types';
import { advance, cleanup, renderHook } from '../test/renderHook';
import { useSession } from './useSession';

const SLUG = 'two-sum';
const STARTER = 'class Solution {}';
const PROBLEM = { slug: SLUG, kind: 'function', starterCode: STARTER, files: [] } as unknown as ProblemDetail;
const ACCEPTED: JudgeResult = {
  status: 'accepted',
  message: null,
  mode: 'submit',
  passed: 3,
  total: 3,
  runtimeMs: 1,
  tests: [],
  compileErrors: null,
};
const STILL_RUNNING = 'Your last run is still going. Wait for it to finish, then try again.';
const SESSION_ENDED = 'Your session ended. Sign in again to save this.';

type Reply = { status: number; body: unknown };
type Call = { method: string; path: string; body: Record<string, unknown> | null; headers: Record<string, string> };

function fakeServer() {
  const calls: Call[] = [];
  const verdicts: Reply[] = [];
  let progress: Progress = {
    slug: SLUG,
    status: 'new',
    code: null,
    notes: null,
    hintsRevealed: 0,
    solutionViewed: false,
    solvedClean: false,
    timeSpentSec: 0,
    firstSolvedAt: null,
  };
  let judging = false;
  let release: (() => void) | null = null;

  const judge = async (): Promise<Reply> => {
    if (judging) return { status: 429, body: { error: 'too_many_runs', message: STILL_RUNNING } };
    judging = true;
    await new Promise<void>((resolve) => (release = resolve));
    judging = false;
    return verdicts.shift() ?? { status: 200, body: ACCEPTED };
  };

  const reply = (call: Call): Reply | Promise<Reply> => {
    if (call.path.endsWith('/submit')) return judge();
    if (call.path.endsWith('/progress') && call.method === 'PUT') {
      progress = { ...progress, ...(call.body as Partial<Progress>) };
      return { status: 200, body: progress };
    }
    if (call.path.endsWith('/progress')) return { status: 200, body: progress };
    return { status: 200, body: PROBLEM };
  };

  vi.stubGlobal('fetch', async (input: string, init: RequestInit = {}) => {
    const call = {
      method: init.method ?? 'GET',
      path: String(input),
      body: init.body ? JSON.parse(String(init.body)) : null,
      headers: (init.headers ?? {}) as Record<string, string>,
    };
    calls.push(call);
    const { status, body } = await reply(call);
    return { ok: status >= 200 && status < 300, status, json: async () => body };
  });

  return {
    calls,
    codeSaves: () => calls.filter((c) => c.method === 'PUT' && c.body !== null && 'code' in c.body).length,
    submits: () => calls.filter((c) => c.path.endsWith('/submit')),
    nextVerdict: (verdict: Reply) => verdicts.push(verdict),
    finishJudging: () => release?.(),
  };
}

async function openProblem() {
  const session = await renderHook(() => useSession(SLUG));
  await advance(0);
  expect(session.current.code).toBe(STARTER);
  return session;
}

beforeEach(() => {
  vi.stubGlobal('window', globalThis);
  vi.stubGlobal('document', { cookie: 'TRACE_XSRF=token', visibilityState: 'visible' });
  vi.useFakeTimers({ toFake: ['setTimeout', 'clearTimeout', 'setInterval', 'clearInterval'] });
  setAccountState({ status: 'signed-in', account: { id: 'ana', email: 'ana@example.com' } });
});

afterEach(async () => {
  await cleanup();
  vi.useRealTimers();
  vi.unstubAllGlobals();
});

describe('saving code while typing', () => {
  it('saves one edit once after the pause, then stays quiet', async () => {
    const server = fakeServer();
    const session = await openProblem();

    await act(async () => session.current.setCode('class Solution { int x; }'));
    await advance(899);
    expect(server.codeSaves()).toBe(0);
    await advance(1);
    expect(server.codeSaves()).toBe(1);
    await advance(10_000);

    expect(server.codeSaves()).toBe(1);
    expect(session.current.saveState).toBe('saved');
  });

  it('saves a burst of typing once, with the last code', async () => {
    const server = fakeServer();
    const session = await openProblem();

    await act(async () => session.current.setCode('class Solution { i }'));
    await advance(300);
    await act(async () => session.current.setCode('class Solution { int }'));
    await advance(5_000);

    const saves = server.calls.filter((c) => c.method === 'PUT' && c.body !== null && 'code' in c.body);
    expect(saves.map((c) => c.body?.code)).toEqual(['class Solution { int }']);
  });

  it('never saves when nothing was typed', async () => {
    const server = fakeServer();
    const session = await openProblem();

    await session.rerender();
    await advance(5_000);

    expect(server.codeSaves()).toBe(0);
  });
});

describe('submitting', () => {
  it('ignores a second submit while the first is judged, and shows the verdict', async () => {
    const server = fakeServer();
    const session = await openProblem();

    await act(async () => {
      void session.current.submit();
      void session.current.submit();
    });
    expect(server.submits()).toHaveLength(1);
    await act(async () => server.finishJudging());
    await advance(0);

    expect(session.current.result?.status).toBe('accepted');
    expect(session.current.actionError).toBeNull();
  });

  it('clears an earlier error once the next submit succeeds', async () => {
    const server = fakeServer();
    const session = await openProblem();
    server.nextVerdict({ status: 503, body: { error: 'runner_failed', message: 'The runner is not available' } });

    await act(async () => {
      const first = session.current.submit();
      server.finishJudging();
      await first;
    });
    expect(session.current.actionError).toBe('The runner is not available');
    await act(async () => {
      const second = session.current.submit();
      server.finishJudging();
      await second;
    });

    expect(session.current.actionError).toBeNull();
    expect(session.current.result?.status).toBe('accepted');
  });

  it('says the session ended instead of a verdict that was not saved', async () => {
    const server = fakeServer();
    const session = await openProblem();
    server.nextVerdict({ status: 401, body: { error: 'session_ended', message: SESSION_ENDED } });

    await act(async () => {
      const submitted = session.current.submit();
      server.finishJudging();
      await submitted;
    });

    expect(server.submits()[0].headers['X-Trace-Account']).toBe('ana');
    expect(session.current.actionError).toBe(SESSION_ENDED);
    expect(session.current.result).toBeNull();
    expect(accountState().status).toBe('signed-out');
  });
});
