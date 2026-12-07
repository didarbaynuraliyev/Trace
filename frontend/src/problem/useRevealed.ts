import { useState } from 'react';
import type { Progress, ProgressUpdate } from '../api/types';
import { DEFAULT_LANGUAGE, type LanguageId } from '../lib/languages';
import { readStored, writeStored } from '../lib/storage';

export interface Revealed {
  hints: number;
  solution: boolean;
}

const NOTHING: Revealed = { hints: 0, solution: false };

const storageKey = (slug: string, language: LanguageId) =>
  language === DEFAULT_LANGUAGE ? `trace.revealed.${slug}` : `trace.revealed.${slug}.${language}`;

const merge = (a: Revealed, b: Revealed): Revealed => ({
  hints: Math.max(a.hints, b.hints),
  solution: a.solution || b.solution,
});

export function readRevealed(slug: string, language: LanguageId): Revealed {
  try {
    const stored: unknown = JSON.parse(readStored(storageKey(slug, language)) ?? 'null');
    if (typeof stored !== 'object' || stored === null) return NOTHING;
    const { hints, solution } = stored as Record<string, unknown>;
    return { hints: Number.isInteger(hints) && Number(hints) > 0 ? Number(hints) : 0, solution: solution === true };
  } catch {
    return NOTHING;
  }
}

export function useRevealed(
  slug: string,
  language: LanguageId,
  progress: Progress,
  save: (update: ProgressUpdate) => Promise<unknown>,
) {
  const [local, setLocal] = useState(() => readRevealed(slug, language));
  const shown = merge(local, { hints: progress.hintsRevealed, solution: progress.solutionViewed });

  const open = (change: Revealed) => {
    writeStored(storageKey(slug, language), JSON.stringify(merge(readRevealed(slug, language), change)));
    setLocal((current) => merge(current, change));
  };

  return {
    ...shown,
    revealHints: (count: number) => {
      open({ hints: count, solution: false });
      void save({ hintsRevealed: count }).catch(() => undefined);
    },
    viewSolution: () => {
      open({ hints: 0, solution: true });
      void save({ solutionViewed: true }).catch(() => undefined);
    },
  };
}
