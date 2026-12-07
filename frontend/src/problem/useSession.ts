import { useCallback, useEffect, useRef, useState } from 'react';
import { useAccount } from '../api/account';
import { api, ApiError, loadProblem } from '../api/client';
import type { Json, JudgeResult, ProblemDetail, Progress, ProgressUpdate, TraceResult } from '../api/types';
import type { LanguageId } from '../lib/languages';
import { initialCode, readFiles, starterCode, starterFiles } from '../lib/projectFiles';
import { useAsync } from '../lib/useAsync';
import { useAutosave } from './useAutosave';
import { useTimer } from './useTimer';

export type Busy = null | 'run' | 'submit' | 'trace';

export interface TraceRun {
  result: TraceResult;
  code: string;
  label: string;
}

const NOT_YET: Progress | null = null;

export function useSession(slug: string, wanted: LanguageId) {
  const problem = useAsync(() => loadProblem(slug, wanted), [slug, wanted]);
  const detail: ProblemDetail | null = problem.data?.slug === slug ? problem.data : null;
  const language = detail?.language ?? null;
  const progress = useAsync<Progress | null>(
    () => (language ? api.progress(slug, language) : Promise.resolve(NOT_YET)),
    [slug, language],
  );
  const { setData: setProgress, reload: reloadProgress } = progress;
  const [code, setCodeState] = useState<string | null>(null);
  const [busy, setBusy] = useState<Busy>(null);
  const busyRef = useRef<Busy>(null);
  const [result, setResult] = useState<JudgeResult | null>(null);
  const [actionError, setActionError] = useState<string | null>(null);
  const [trace, setTrace] = useState<TraceRun | null>(null);
  const [attemptsVersion, setAttemptsVersion] = useState(0);
  const signedOut = useAccount().status === 'signed-out';

  const state: Progress | null = progress.data?.slug === slug && progress.data.language === language ? progress.data : null;

  const save = useCallback(
    (update: ProgressUpdate) => {
      if (signedOut) return Promise.reject(new ApiError('Sign in to save your progress', 401));
      if (!language) return Promise.reject(new ApiError('The problem is still loading', 0));
      return api.updateProgress(slug, language, update).then((saved) => {
        setProgress((current) => (current?.slug === saved.slug && current.language === saved.language ? saved : current));
        return saved;
      });
    },
    [slug, language, setProgress, signedOut],
  );

  const saveCode = useCallback((next: string) => save({ code: next }), [save]);
  const { state: saveState, edit: editCode, reset: resetAutosave } = useAutosave(saveCode, 900);
  const timer = useTimer(`${slug}:${language ?? ''}`, (seconds) => void save({ addSeconds: seconds }).catch(() => undefined));
  const startTimer = timer.start;

  useEffect(() => {
    resetAutosave();
    setCodeState(null);
    setResult(null);
    setTrace(null);
    setActionError(null);
  }, [slug, language, resetAutosave]);

  useEffect(() => {
    if (code === null && detail && state) setCodeState(initialCode(detail, state.code));
  }, [code, detail, state]);

  const setCode = useCallback(
    (next: string) => {
      setCodeState(next);
      editCode(next);
      startTimer();
    },
    [editCode, startTimer],
  );

  const act = useCallback(
    async <T,>(kind: Exclude<Busy, null>, action: () => Promise<T>): Promise<T | null> => {
      if (busyRef.current) return null;
      busyRef.current = kind;
      setBusy(kind);
      setActionError(null);
      try {
        const value = await action();
        setActionError(null);
        return value;
      } catch (e) {
        setActionError(e instanceof Error ? e.message : String(e));
        return null;
      } finally {
        busyRef.current = null;
        setBusy(null);
      }
    },
    [],
  );

  const run = useCallback(
    async (customInputs: Record<string, Json>[]) => {
      if (code === null || !language) return;
      const files = projectFiles(detail, code);
      const r = await act('run', () => api.run(slug, language, code, customInputs, files));
      if (r) setResult(r);
    },
    [act, code, slug, language, detail],
  );

  const submit = useCallback(async () => {
    if (code === null || !language) return;
    const files = projectFiles(detail, code);
    const r = await act('submit', () => api.submit(slug, language, code, files));
    if (!r) return;
    setResult(r);
    setAttemptsVersion((v) => v + 1);
    reloadProgress();
  }, [act, code, slug, language, reloadProgress, detail]);

  const traceMine = useCallback(
    async (input: Record<string, Json>, label: string) => {
      if (code === null || !language) return;
      const snapshot = code;
      const r = await act('trace', () => api.trace(slug, language, snapshot, input));
      if (r) setTrace({ result: r, code: snapshot, label });
    },
    [act, code, slug, language],
  );

  return {
    problem: { ...problem, data: detail },
    progress: { ...progress, data: state },
    language,
    code,
    setCode,
    resetCode: () => detail && setCode(starterCode(detail)),
    saveState,
    save,
    timer,
    busy,
    result,
    actionError,
    trace,
    clearTrace: () => setTrace(null),
    run,
    submit,
    traceMine,
    attemptsVersion,
  };
}

export type Session = ReturnType<typeof useSession>;

function projectFiles(problem: ProblemDetail | null, code: string): Record<string, string> | undefined {
  return problem?.kind === 'project' ? readFiles(code, starterFiles(problem)) : undefined;
}
