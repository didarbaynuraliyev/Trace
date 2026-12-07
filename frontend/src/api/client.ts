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
import { DEFAULT_LANGUAGE, type LanguageId } from '../lib/languages';
import { accountState, csrfToken, setAccountState } from './account';
import { BASE } from './paths';

export const ACCOUNT_HEADER = 'X-Trace-Account';
export const LANGUAGE_NOT_OFFERED = 'language_not_offered';

export class ApiError extends Error {
  constructor(
    message: string,
    readonly status: number,
    readonly code: string | null = null,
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
  if (!response.ok) {
    throw new ApiError(body?.message ?? `Request failed (${response.status})`, response.status, typeof body?.error === 'string' ? body.error : null);
  }
  return body as T;
}

function writeHeaders(): Record<string, string> {
  const account = accountState();
  const claim: Record<string, string> = account.status === 'signed-in' ? { [ACCOUNT_HEADER]: account.account.id } : {};
  return { 'X-XSRF-TOKEN': csrfToken(), ...claim };
}

const post = <T>(path: string, body: unknown) => request<T>(path, { method: 'POST', body: JSON.stringify(body) });
const slugPath = (slug: string) => `/problems/${encodeURIComponent(slug)}`;
const inLanguage = (path: string, language: LanguageId) => `${path}?language=${encodeURIComponent(language)}`;

export const api = {
  roadmap: (language: LanguageId) => request<Roadmap>(inLanguage('/roadmap', language)),
  system: () => request<SystemInfo>('/system'),
  problem: (slug: string, language: LanguageId) => request<ProblemDetail>(inLanguage(slugPath(slug), language)),
  progress: (slug: string, language: LanguageId) => request<Progress>(inLanguage(`${slugPath(slug)}/progress`, language)),
  updateProgress: (slug: string, language: LanguageId, update: ProgressUpdate) =>
    request<Progress>(inLanguage(`${slugPath(slug)}/progress`, language), { method: 'PUT', body: JSON.stringify(update) }),
  attempts: (slug: string, language: LanguageId) => request<Attempt[]>(inLanguage(`${slugPath(slug)}/attempts`, language)),
  run: (slug: string, language: LanguageId, code: string, customInputs: Record<string, Json>[], files?: Record<string, string>) =>
    post<JudgeResult>(`${slugPath(slug)}/run`, files ? { language, files } : { language, code, customInputs }),
  submit: (slug: string, language: LanguageId, code: string, files?: Record<string, string>) =>
    post<JudgeResult>(`${slugPath(slug)}/submit`, files ? { language, files } : { language, code }),
  trace: (slug: string, language: LanguageId, code: string, input: Record<string, Json>) =>
    post<TraceResult>(`${slugPath(slug)}/trace`, { language, code, input }),
};

export async function loadProblem(slug: string, wanted: LanguageId): Promise<ProblemDetail> {
  try {
    return await api.problem(slug, wanted);
  } catch (e) {
    if (wanted !== DEFAULT_LANGUAGE && e instanceof ApiError && e.code === LANGUAGE_NOT_OFFERED) return api.problem(slug, DEFAULT_LANGUAGE);
    throw e;
  }
}

export async function loadRoadmap(wanted: LanguageId): Promise<Roadmap> {
  const roadmap = await api.roadmap(wanted);
  if (wanted === DEFAULT_LANGUAGE || roadmap.languages.includes(wanted)) return roadmap;
  return api.roadmap(DEFAULT_LANGUAGE);
}
