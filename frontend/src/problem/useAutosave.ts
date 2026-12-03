import { useCallback, useEffect, useRef, useState } from 'react';
import { ApiError } from '../api/client';

export type SaveState = 'idle' | 'saving' | 'saved' | 'error' | 'signed-out';

export const needsSignIn = (error: unknown) => error instanceof ApiError && error.status === 401;

interface Pending {
  timer: number;
  run: () => void;
}

export function useAutosave<T>(save: (value: T) => Promise<unknown>, delay: number) {
  const [state, setState] = useState<SaveState>('idle');
  const pending = useRef<Pending | null>(null);
  const latest = useRef(0);

  const flush = useCallback(() => {
    const waiting = pending.current;
    if (!waiting) return;
    window.clearTimeout(waiting.timer);
    waiting.run();
  }, []);

  useEffect(() => flush, [flush]);

  const edit = useCallback(
    (value: T) => {
      const id = ++latest.current;
      if (pending.current) window.clearTimeout(pending.current.timer);
      const run = () => {
        pending.current = null;
        save(value).then(
          () => id === latest.current && setState('saved'),
          (error: unknown) => id === latest.current && setState(needsSignIn(error) ? 'signed-out' : 'error'),
        );
      };
      pending.current = { timer: window.setTimeout(run, delay), run };
      setState('saving');
    },
    [save, delay],
  );

  const reset = useCallback(() => {
    flush();
    latest.current += 1;
    setState('idle');
  }, [flush]);

  return { state, edit, reset };
}
