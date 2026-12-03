import { act } from 'react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { ApiError } from '../api/client';
import { advance, cleanup, renderHook } from '../test/renderHook';
import { useAutosave } from './useAutosave';

const DELAY = 700;

beforeEach(() => {
  vi.stubGlobal('window', globalThis);
  vi.useFakeTimers({ toFake: ['setTimeout', 'clearTimeout', 'setInterval', 'clearInterval'] });
});

afterEach(async () => {
  await cleanup();
  vi.useRealTimers();
  vi.unstubAllGlobals();
});

describe('saving notes while typing', () => {
  it('saves one edit once after the pause, then stays quiet however often the page renders', async () => {
    const save = vi.fn(async (_notes: string) => undefined);
    const notes = await renderHook(() => useAutosave((text: string) => save(text), DELAY));

    await act(async () => notes.current.edit('two pointers'));
    await advance(DELAY);
    for (let i = 0; i < 20; i++) await notes.rerender();
    await advance(10_000);

    expect(save.mock.calls).toEqual([['two pointers']]);
    expect(notes.current.state).toBe('saved');
  });

  it('saves a burst of typing once, with the last text', async () => {
    const save = vi.fn(async (_notes: string) => undefined);
    const notes = await renderHook(() => useAutosave(save, DELAY));

    await act(async () => notes.current.edit('two'));
    await advance(200);
    await act(async () => notes.current.edit('two pointers'));
    await advance(5_000);

    expect(save.mock.calls).toEqual([['two pointers']]);
  });

  it('asks a signed-out visitor to sign in once, without retrying', async () => {
    const save = vi.fn(async (_notes: string) => Promise.reject(new ApiError('Sign in to save your progress', 401)));
    const notes = await renderHook(() => useAutosave(save, DELAY));

    await act(async () => notes.current.edit('two pointers'));
    await advance(10_000);

    expect(save).toHaveBeenCalledTimes(1);
    expect(notes.current.state).toBe('signed-out');
  });

  it('sends an edit that is still waiting when the notes close', async () => {
    const save = vi.fn(async (_notes: string) => undefined);
    const notes = await renderHook(() => useAutosave(save, DELAY));

    await act(async () => notes.current.edit('two pointers'));
    await notes.unmount();

    expect(save.mock.calls).toEqual([['two pointers']]);
  });
});
