import { act } from 'react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { accountState, setAccountState } from '../api/account';
import type { JudgeResult, ProblemDetail, Progress } from '../api/types';
import type { LanguageId } from '../lib/languages';
import { advance, cleanup, renderHook } from '../test/renderHook';
import { useSession } from './useSession';

const SLUG = 'two-sum';
const STARTER = 'class Solution {}';
const PYTHON_STARTER = 'class Solution:\n    def two_sum(self, nums: list[int], target: int) -> list[int]:\n        pass\n';
const PROBLEM = { slug: SLUG, kind: 'function', starterCode: STARTER, files: [], language: 'java', languages: ['java'] } as unknown as ProblemDetail;
const IN_PYTHON = { ...PROBLEM, starterCode: PYTHON_STARTER, language: 'python', languages: ['java', 'python'] } as ProblemDetail;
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
const NOT_OFFERED = { status: 400, body: { error: 'language_not_offered', message: 'This problem is not available in Python yet.' } };

type Reply = { status: number; body: unknown };
type Call = { method: string; path: string; language: string | null; body: Record<string, unknown> | null; headers: Record<string, string> };

const emptyProgress = (language: LanguageId, code: string | null = null): Progress => ({
  slug: SLUG,
  language,
  status: 'new',
  code,
  notes: null,
  hintsRevealed: 0,
  solutionViewed: false,
  solvedClean: false,
  timeSpentSec: 0,
  firstSolvedAt: null,
});

function fakeServer(problems: Partial<Record<LanguageId, ProblemDetail>> = { java: PROBLEM }, saved: Partial<Record<LanguageId, string>> = {}) {
  const calls: Call[] = [];
  const verdicts: Reply[] = [];
  const progress = new Map<string, Progress>();
  let judging = false;
  let release: (() => void) | null = null;

  const judge = async (): Promise<Reply> => {
    if (judging) return { status: 429, body: { error: 'too_many_runs', message: STILL_RUNNING } };
    judging = true;
    await new Promise<void>((resolve) => (release = resolve));
    judging = false;
    return verdicts.shift() ?? { status: 200, body: ACCEPTED };
  };

  const progressOf = (language: LanguageId) => progress.get(language) ?? emptyProgress(language, saved[language] ?? null);

  const reply = (call: Call): Reply | Promise<Reply> => {
    const language = (call.language ?? 'java') as LanguageId;
    if (call.path.endsWith('/submit')) return judge();
    if (call.path.endsWith('/progress') && call.method === 'PUT') {
      progress.set(language, { ...progressOf(language), ...(call.body as Partial<Progress>) });
      return { status: 200, body: progressOf(language) };
    }
    if (call.path.endsWith('/progress')) return { status: 200, body: progressOf(language) };
    const problem = problems[language];
    return problem ? { status: 200, body: problem } : NOT_OFFERED;
  };

  vi.stubGlobal('fetch', async (input: string, init: RequestInit = {}) => {
    const url = new URL(String(input), 'http://localhost');
    const call = {
      method: init.method ?? 'GET',
      path: url.pathname,
      language: url.searchParams.get('language'),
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

async function openProblem(language: LanguageId = 'java', expected = STARTER) {
  const session = await renderHook(() => useSession(SLUG, language));
  await advance(0);
  expect(session.current.code).toBe(expected);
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

describe('working in a language', () => {
  it('opens the code saved in that language, or its starter', async () => {
    fakeServer({ java: PROBLEM, python: IN_PYTHON }, { java: 'class Solution { int saved; }' });

    const session = await openProblem('python', PYTHON_STARTER);

    expect(session.current.language).toBe('python');
  });

  it('saves, submits and resets in that language only', async () => {
    const server = fakeServer({ java: PROBLEM, python: IN_PYTHON }, { python: 'class Solution:\n    pass\n' });
    const session = await openProblem('python', 'class Solution:\n    pass\n');

    await act(async () => session.current.setCode('class Solution:\n    x = 1\n'));
    await advance(900);
    await act(async () => {
      const submitted = session.current.submit();
      server.finishJudging();
      await submitted;
    });
    await act(async () => session.current.resetCode());

    const writes = server.calls.filter((c) => c.method !== 'GET');
    expect(writes.filter((c) => c.method === 'PUT').map((c) => c.language)).toEqual(['python']);
    expect(server.submits()[0].body).toMatchObject({ language: 'python', code: 'class Solution:\n    x = 1\n' });
    expect(session.current.code).toBe(PYTHON_STARTER);
  });

  it('opens Java when the problem is not offered in the wanted language', async () => {
    const server = fakeServer({ java: PROBLEM });

    const session = await openProblem('python', STARTER);

    expect(session.current.language).toBe('java');
    expect(server.calls.filter((c) => c.path.endsWith('/progress')).map((c) => c.language)).toEqual(['java']);
  });
});
