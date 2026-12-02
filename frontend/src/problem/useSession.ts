import { useCallback, useEffect, useRef, useState } from 'react';
import { useAccount } from '../api/account';
import { api, ApiError } from '../api/client';
import type { Json, JudgeResult, ProblemDetail, Progress, ProgressUpdate, TraceResult } from '../api/types';
import { initialCode, readFiles, starterCode, starterFiles } from '../lib/projectFiles';
import { useAsync } from '../lib/useAsync';
import { useTimer } from './useTimer';

export type Busy = null | 'run' | 'submit' | 'trace';
export type SaveState = 'idle' | 'saving' | 'saved' | 'error' | 'signed-out';

export const needsSignIn = (error: unknown) => error instanceof ApiError && error.status === 401;

export interface TraceRun {
  result: TraceResult;
  code: string;
  label: string;
}

export function useSession(slug: string) {
  const problem = useAsync(() => api.problem(slug), [slug]);
  const progress = useAsync(() => api.progress(slug), [slug]);
  const [code, setCodeState] = useState<string | null>(null);
  const [saveState, setSaveState] = useState<SaveState>('idle');
  const [busy, setBusy] = useState<Busy>(null);
  const [result, setResult] = useState<JudgeResult | null>(null);
  const [actionError, setActionError] = useState<string | null>(null);
  const [trace, setTrace] = useState<TraceRun | null>(null);
  const [attemptsVersion, setAttemptsVersion] = useState(0);
  const dirty = useRef(false);
  const signedOut = useAccount().status === 'signed-out';

  const detail: ProblemDetail | null = problem.data?.slug === slug ? problem.data : null;
  const state: Progress | null = progress.data?.slug === slug ? progress.data : null;

  const save = useCallback(
    (update: ProgressUpdate) => {
      if (signedOut) return Promise.reject(new ApiError('Sign in to save your progress', 401));
      return api.updateProgress(slug, update).then((p) => {
        progress.setData(p);
        return p;
      });
    },
    [slug, progress, signedOut],
  );

  const timer = useTimer(slug, (seconds) => void save({ addSeconds: seconds }).catch(() => undefined));

  useEffect(() => {
    dirty.current = false;
    setCodeState(null);
    setResult(null);
    setTrace(null);
    setActionError(null);
    setSaveState('idle');
  }, [slug]);

  useEffect(() => {
    if (code === null && detail && state) setCodeState(initialCode(detail, state.code));
  }, [code, detail, state]);

  useEffect(() => {
    if (!dirty.current || code === null) return;
    setSaveState('saving');
    const id = window.setTimeout(() => {
      save({ code })
        .then(() => setSaveState('saved'))
        .catch((error: unknown) => setSaveState(needsSignIn(error) ? 'signed-out' : 'error'));
    }, 900);
    return () => window.clearTimeout(id);
  }, [code, save]);

  const setCode = useCallback(
    (next: string) => {
      dirty.current = true;
      setCodeState(next);
      timer.start();
    },
    [timer],
  );

  const act = useCallback(
    async <T,>(kind: Exclude<Busy, null>, action: () => Promise<T>): Promise<T | null> => {
      setBusy(kind);
      setActionError(null);
      try {
        return await action();
      } catch (e) {
        setActionError(e instanceof Error ? e.message : String(e));
        return null;
      } finally {
        setBusy(null);
      }
    },
    [],
  );

  const run = useCallback(
    async (customInputs: Record<string, Json>[]) => {
      if (code === null) return;
      const files = projectFiles(detail, code);
      const r = await act('run', () => api.run(slug, code, customInputs, files));
      if (r) setResult(r);
    },
    [act, code, slug, detail],
  );

  const submit = useCallback(async () => {
    if (code === null) return;
    const files = projectFiles(detail, code);
    const r = await act('submit', () => api.submit(slug, code, files));
    if (!r) return;
    setResult(r);
    setAttemptsVersion((v) => v + 1);
    progress.reload();
  }, [act, code, slug, progress, detail]);

  const traceMine = useCallback(
    async (input: Record<string, Json>, label: string) => {
      if (code === null) return;
      const snapshot = code;
      const r = await act('trace', () => api.trace(slug, snapshot, input));
      if (r) setTrace({ result: r, code: snapshot, label });
    },
    [act, code, slug],
  );

  return {
    problem: { ...problem, data: detail },
    progress: { ...progress, data: state },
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
