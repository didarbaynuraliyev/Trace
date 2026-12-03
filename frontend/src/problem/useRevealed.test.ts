import { act } from 'react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { ApiError } from '../api/client';
import type { Progress, ProgressUpdate } from '../api/types';
import { cleanup, renderHook } from '../test/renderHook';
import { useRevealed } from './useRevealed';

const NOTHING_OPENED: Progress = {
  slug: 'two-sum',
  status: 'new',
  code: null,
  notes: null,
  hintsRevealed: 0,
  solutionViewed: false,
  solvedClean: false,
  timeSpentSec: 0,
  firstSolvedAt: null,
};

const signedOut = async (_update: ProgressUpdate) => Promise.reject(new ApiError('Sign in to save your progress', 401));
const offline = async (_update: ProgressUpdate) => Promise.reject(new ApiError('Practice did not answer.', 0));

beforeEach(() => {
  const items = new Map<string, string>();
  vi.stubGlobal('localStorage', {
    getItem: (key: string) => items.get(key) ?? null,
    setItem: (key: string, value: string) => void items.set(key, value),
  });
});

afterEach(async () => {
  await cleanup();
  vi.unstubAllGlobals();
});

describe('opening hints and the solution', () => {
  it('opens a hint for a signed-out visitor although nothing is saved', async () => {
    const save = vi.fn(signedOut);
    const revealed = await renderHook(() => useRevealed('two-sum', NOTHING_OPENED, save));

    await act(async () => revealed.current.revealHints(1));

    expect(revealed.current.hints).toBe(1);
    expect(save).toHaveBeenCalledWith({ hintsRevealed: 1 });
  });

  it('shows the solution to a signed-out visitor', async () => {
    const revealed = await renderHook(() => useRevealed('two-sum', NOTHING_OPENED, signedOut));

    await act(async () => revealed.current.viewSolution());

    expect(revealed.current.solution).toBe(true);
  });

  it('keeps a hint open when saving it fails', async () => {
    const revealed = await renderHook(() => useRevealed('two-sum', NOTHING_OPENED, offline));

    await act(async () => revealed.current.revealHints(2));

    expect(revealed.current.hints).toBe(2);
  });

  it('remembers what was opened, for each problem on its own', async () => {
    const first = await renderHook(() => useRevealed('two-sum', NOTHING_OPENED, signedOut));
    await act(async () => {
      first.current.revealHints(2);
      first.current.viewSolution();
    });
    await first.unmount();

    const again = await renderHook(() => useRevealed('two-sum', NOTHING_OPENED, signedOut));
    const other = await renderHook(() => useRevealed('3sum', { ...NOTHING_OPENED, slug: '3sum' }, signedOut));

    expect([again.current.hints, again.current.solution]).toEqual([2, true]);
    expect([other.current.hints, other.current.solution]).toEqual([0, false]);
  });

  it('shows what the account already opened elsewhere', async () => {
    const saved = { ...NOTHING_OPENED, hintsRevealed: 3, solutionViewed: true };
    const revealed = await renderHook(() => useRevealed('two-sum', saved, signedOut));

    expect([revealed.current.hints, revealed.current.solution]).toEqual([3, true]);
  });
});
