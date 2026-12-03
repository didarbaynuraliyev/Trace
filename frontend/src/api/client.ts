import type {
  Attempt,
  Json,
  JudgeResult,
  ProblemDetail,
  Progress,
  ProgressUpdate,
  Roadmap,
  SystemInfo,
  TraceResult,
} from './types';
import { accountState, csrfToken, setAccountState } from './account';
import { BASE } from './paths';

export const ACCOUNT_HEADER = 'X-Trace-Account';

export class ApiError extends Error {
  constructor(
    message: string,
    readonly status: number,
  ) {
    super(message);
  }
}

async function request<T>(path: string, init?: RequestInit): Promise<T> {
  const changes = (init?.method ?? 'GET') !== 'GET';
  let response: Response;
  try {
    response = await fetch(`${BASE}/api${path}`, {
      ...init,
      headers: { 'Content-Type': 'application/json', ...(changes ? writeHeaders() : {}), ...init?.headers },
    });
  } catch {
    throw new ApiError('Practice did not answer. Check that Trace is still running in the terminal, then try again.', 0);
  }
  const body = await response.json().catch(() => null);
  if (response.status === 401) setAccountState({ status: 'signed-out' });
  if (!response.ok) throw new ApiError(body?.message ?? `Request failed (${response.status})`, response.status);
  return body as T;
}

function writeHeaders(): Record<string, string> {
  const account = accountState();
  const claim: Record<string, string> = account.status === 'signed-in' ? { [ACCOUNT_HEADER]: account.account.id } : {};
  return { 'X-XSRF-TOKEN': csrfToken(), ...claim };
}

const post = <T>(path: string, body: unknown) => request<T>(path, { method: 'POST', body: JSON.stringify(body) });
const slugPath = (slug: string) => `/problems/${encodeURIComponent(slug)}`;

export const api = {
  roadmap: () => request<Roadmap>('/roadmap'),
  system: () => request<SystemInfo>('/system'),
  problem: (slug: string) => request<ProblemDetail>(slugPath(slug)),
  progress: (slug: string) => request<Progress>(`${slugPath(slug)}/progress`),
  updateProgress: (slug: string, update: ProgressUpdate) =>
    request<Progress>(`${slugPath(slug)}/progress`, { method: 'PUT', body: JSON.stringify(update) }),
  attempts: (slug: string) => request<Attempt[]>(`${slugPath(slug)}/attempts`),
  run: (slug: string, code: string, customInputs: Record<string, Json>[], files?: Record<string, string>) =>
    post<JudgeResult>(`${slugPath(slug)}/run`, files ? { files } : { code, customInputs }),
  submit: (slug: string, code: string, files?: Record<string, string>) =>
    post<JudgeResult>(`${slugPath(slug)}/submit`, files ? { files } : { code }),
  trace: (slug: string, code: string, input: Record<string, Json>) =>
    post<TraceResult>(`${slugPath(slug)}/trace`, { code, input }),
};
