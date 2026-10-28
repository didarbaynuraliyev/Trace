import { describe, expect, it } from 'vitest';
import type { TraceStep } from '../api/types';
import { autoFrames } from './auto';
import type { ArrayItem, MapItem, VarsItem } from './types';

const heap = (seen: [number, number][]) => ({
  '1': { k: 'array' as const, type: 'int[]', len: 4, v: [4, 9, 1, 6] },
  '2': { k: 'map' as const, type: 'HashMap', len: seen.length, v: seen },
});

const step = (line: number, locals: TraceStep['stack'][0]['locals'], seen: [number, number][]): TraceStep => ({
  line,
  event: 'line',
  stack: [{ method: 'twoSum', line, locals }],
  heap: heap(seen),
});

describe('autoFrames', () => {
  const frames = autoFrames([
    step(5, { nums: { r: '1' }, target: 7, seen: { r: '2' }, i: 0 }, []),
    step(9, { nums: { r: '1' }, target: 7, seen: { r: '2' }, i: 0, need: 3 }, [[4, 0]]),
    step(5, { nums: { r: '1' }, target: 7, seen: { r: '2' }, i: 1 }, [[4, 0]]),
  ]);

  it('turns arrays into cells and index variables into pointers', () => {
    const nums = frames[2].items.find((x) => x.id === 'auto-nums') as ArrayItem;
    expect(nums.values).toEqual([4, 9, 1, 6]);
    expect(nums.pointers).toEqual({ i: 1 });
  });

  it('highlights changed variables and new map entries', () => {
    const vars = frames[1].items.find((x) => x.kind === 'vars') as VarsItem;
    expect(vars.marks.need).toBe('active');
    expect(vars.marks.target).toBeUndefined();
    const seen = frames[1].items.find((x) => x.kind === 'map') as MapItem;
    expect(seen.entries).toEqual([[4, 0]]);
    expect(seen.marks['4']).toBe('found');
  });

  it('describes what changed in the note', () => {
    expect(frames[2].note).toBe('Line 5: i = 1');
  });

  it('follows linked lists and places node pointers', () => {
    const [frame] = autoFrames([
      {
        line: 3,
        event: 'line',
        stack: [{ method: 'reverseList', line: 3, locals: { head: { r: 'a' }, curr: { r: 'b' } } }],
        heap: {
          a: { k: 'obj', type: 'ListNode', f: { val: 1, next: { r: 'b' } } },
          b: { k: 'obj', type: 'ListNode', f: { val: 2, next: null } },
        },
      },
    ]);
    const list = frame.items[0] as ArrayItem;
    expect(list.values).toEqual([1, 2]);
    expect(list.pointers).toEqual({ curr: 1 });
  });
});
