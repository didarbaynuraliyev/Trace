import { useCallback, useEffect, useRef, useState } from 'react';

const FLUSH_EVERY = 30;

export interface TimerState {
  running: boolean;
  elapsed: number;
  start: () => void;
  toggle: () => void;
  reset: () => void;
}

export function useTimer(key: string, onFlush: (seconds: number) => void): TimerState {
  const [running, setRunning] = useState(false);
  const [elapsed, setElapsed] = useState(0);
  const pending = useRef(0);
  const flushRef = useRef(onFlush);
  flushRef.current = onFlush;

  const flush = useCallback(() => {
    if (pending.current > 0) flushRef.current(pending.current);
    pending.current = 0;
  }, []);

  useEffect(() => {
    setRunning(false);
    setElapsed(0);
    return flush;
  }, [key, flush]);

  useEffect(() => {
    if (!running) return;
    const id = window.setInterval(() => {
      if (document.visibilityState === 'hidden') return;
      setElapsed((e) => e + 1);
      pending.current += 1;
      if (pending.current >= FLUSH_EVERY) flush();
    }, 1000);
    return () => {
      window.clearInterval(id);
      flush();
    };
  }, [running, flush]);

  return {
    running,
    elapsed,
    start: useCallback(() => setRunning(true), []),
    toggle: useCallback(() => setRunning((r) => !r), []),
    reset: useCallback(() => {
      setRunning(false);
      setElapsed(0);
    }, []),
  };
}
