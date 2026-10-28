import { useCallback, useEffect, useState } from 'react';
import { readStored, writeStored } from './storage';

export type Theme = 'dark' | 'light';

const KEY = 'trace.theme';

function current(): Theme {
  return document.documentElement.dataset.theme === 'light' ? 'light' : 'dark';
}

export function useTheme(): [Theme, () => void] {
  const [theme, setTheme] = useState<Theme>(() => (readStored(KEY) === 'light' ? 'light' : current()));

  useEffect(() => {
    document.documentElement.dataset.theme = theme;
    writeStored(KEY, theme);
    window.dispatchEvent(new CustomEvent('trace-theme', { detail: theme }));
  }, [theme]);

  useEffect(() => {
    const sync = (e: Event) => setTheme((e as CustomEvent<Theme>).detail);
    window.addEventListener('trace-theme', sync);
    return () => window.removeEventListener('trace-theme', sync);
  }, []);

  const toggle = useCallback(() => setTheme((t) => (t === 'dark' ? 'light' : 'dark')), []);
  return [theme, toggle];
}

export function cssVar(name: string): string {
  return getComputedStyle(document.documentElement).getPropertyValue(name).trim();
}
