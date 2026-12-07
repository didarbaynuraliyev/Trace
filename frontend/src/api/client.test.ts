import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { accountState, setAccountState } from './account';
import { ACCOUNT_HEADER, api, ApiError, loadProblem, loadRoadmap } from './client';

const SESSION_ENDED = 'Your session ended. Sign in again to save this.';
const ANA = { status: 'signed-in', account: { id: 'ana', email: 'ana@example.com' } } as const;

type Sent = { path: string; method: string; headers: Record<string, string>; body: Record<string, unknown> | null };

function routing(reply: (path: string) => { status: number; body: unknown }): Sent[] {
  const sent: Sent[] = [];
  vi.stubGlobal('fetch', async (input: string, init: RequestInit = {}) => {
    sent.push({
      path: String(input),
      method: init.method ?? 'GET',
      headers: (init.headers ?? {}) as Record<string, string>,
      body: init.body ? JSON.parse(String(init.body)) : null,
    });
    const { status, body } = reply(String(input));
    return { ok: status < 400, status, json: async () => body };
  });
  return sent;
}

const answering = (status: number, body: unknown): Sent[] => routing(() => ({ status, body }));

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

    await api.submit('two-sum', 'java', 'class Solution {}');

    expect(sent[0].headers[ACCOUNT_HEADER]).toBe('ana');
    expect(sent[0].headers['X-XSRF-TOKEN']).toBe('token');
  });

  it('names no account on reads', async () => {
    setAccountState(ANA);
    const sent = answering(200, {});

    await api.progress('two-sum', 'java');

    expect(sent[0].headers[ACCOUNT_HEADER]).toBeUndefined();
  });

  it('names no account for a signed-out visitor', async () => {
    setAccountState({ status: 'signed-out' });
    const sent = answering(200, {});

    await api.submit('two-sum', 'java', 'class Solution {}');

    expect(sent[0].headers[ACCOUNT_HEADER]).toBeUndefined();
  });
});

describe('a session that ended on the server', () => {
  it('switches the page to signed out and passes on the reason', async () => {
    setAccountState(ANA);
    answering(401, { error: 'session_ended', message: SESSION_ENDED });

    const failure = await api.submit('two-sum', 'java', 'class Solution {}').catch((e: unknown) => e);

    expect(failure).toBeInstanceOf(ApiError);
    expect((failure as ApiError).message).toBe(SESSION_ENDED);
    expect(accountState().status).toBe('signed-out');
  });
});

describe('asking in a language', () => {
  beforeEach(() => setAccountState({ status: 'signed-out' }));

  it('asks for the roadmap, a problem, its progress and its attempts in the language', async () => {
    const sent = answering(200, {});

    await api.roadmap('python');
    await api.problem('two-sum', 'python');
    await api.progress('two-sum', 'python');
    await api.attempts('two-sum', 'python');

    expect(sent.map((s) => s.path)).toEqual([
      '/practice/api/roadmap?language=python',
      '/practice/api/problems/two-sum?language=python',
      '/practice/api/problems/two-sum/progress?language=python',
      '/practice/api/problems/two-sum/attempts?language=python',
    ]);
  });

  it('saves progress in the language', async () => {
    const sent = answering(200, {});

    await api.updateProgress('two-sum', 'csharp', { notes: 'two pointers' });

    expect(sent[0]).toMatchObject({ method: 'PUT', path: '/practice/api/problems/two-sum/progress?language=csharp', body: { notes: 'two pointers' } });
  });

  it('runs and submits in the language', async () => {
    const sent = answering(200, {});

    await api.run('two-sum', 'python', 'class Solution: pass', [{ nums: [1] }]);
    await api.submit('two-sum', 'python', 'class Solution: pass');
    await api.submit('pool', 'typescript', '', { 'pool.ts': 'export class Pool {}' });

    expect(sent.map((s) => s.body)).toEqual([
      { language: 'python', code: 'class Solution: pass', customInputs: [{ nums: [1] }] },
      { language: 'python', code: 'class Solution: pass' },
      { language: 'typescript', files: { 'pool.ts': 'export class Pool {}' } },
    ]);
  });

  it('steps through Java code', async () => {
    const sent = answering(200, {});

    await api.trace('two-sum', 'java', 'class Solution {}', { nums: [1] });

    expect(sent[0].body).toEqual({ language: 'java', code: 'class Solution {}', input: { nums: [1] } });
  });

  it('passes on why the server refused', async () => {
    answering(400, { error: 'language_not_offered', message: 'This problem is not available in Python yet.' });

    const failure = await api.problem('reverse-list', 'python').catch((e: unknown) => e);

    expect(failure).toBeInstanceOf(ApiError);
    expect((failure as ApiError).code).toBe('language_not_offered');
    expect((failure as ApiError).message).toBe('This problem is not available in Python yet.');
  });
});

describe('opening a problem', () => {
  beforeEach(() => setAccountState({ status: 'signed-out' }));

  it('opens it in Java when it is not offered in the wanted language', async () => {
    const sent = routing((path) =>
      path.endsWith('language=python')
        ? { status: 400, body: { error: 'language_not_offered', message: 'Not in Python yet' } }
        : { status: 200, body: { slug: 'reverse-list', language: 'java' } },
    );

    const problem = await loadProblem('reverse-list', 'python');

    expect(problem.language).toBe('java');
    expect(sent.map((s) => s.path)).toEqual([
      '/practice/api/problems/reverse-list?language=python',
      '/practice/api/problems/reverse-list?language=java',
    ]);
  });

  it('passes other failures on', async () => {
    const sent = answering(404, { error: 'not_found', message: 'Problem soon is not available yet' });

    const failure = await loadProblem('soon', 'python').catch((e: unknown) => e);

    expect((failure as ApiError).message).toBe('Problem soon is not available yet');
    expect(sent).toHaveLength(1);
  });
});

describe('opening the roadmap', () => {
  beforeEach(() => setAccountState({ status: 'signed-out' }));

  it('shows Java when no problem is offered in the wanted language yet', async () => {
    const sent = routing((path) => ({ status: 200, body: { language: path.endsWith('python') ? 'python' : 'java', languages: ['java'] } }));

    const roadmap = await loadRoadmap('python');

    expect(roadmap.language).toBe('java');
    expect(sent).toHaveLength(2);
  });

  it('asks once when the wanted language is offered', async () => {
    const sent = answering(200, { language: 'python', languages: ['java', 'python'] });

    expect((await loadRoadmap('python')).language).toBe('python');
    expect(sent).toHaveLength(1);
  });
});
