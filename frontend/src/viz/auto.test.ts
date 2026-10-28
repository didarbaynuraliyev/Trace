import { describe, expect, it } from 'vitest';
import type { TraceStep } from '../api/types';
import { autoFrames } from './auto';
import type { ArrayItem, LinkedItem, MapItem, TreeItem, VarsItem } from './types';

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

  it('draws linked lists with node pointers and keeps node positions while links change', () => {
    const node = (val: number, next: string | null) => ({ k: 'obj' as const, type: 'ListNode', f: { val, next: next ? { r: next } : null } });
    const frames = autoFrames([
      {
        line: 3, event: 'line', heap: { a: node(1, 'b'), b: node(2, null) },
        stack: [{ method: 'reverseList', line: 3, locals: { head: { r: 'a' }, curr: { r: 'b' } } }],
      },
      {
        line: 5, event: 'line', heap: { a: node(1, null), b: node(2, 'a') },
        stack: [{ method: 'reverseList', line: 5, locals: { head: { r: 'a' }, prev: { r: 'b' } } }],
      },
    ]);
    const before = frames[0].items[0] as LinkedItem;
    expect(before.nodes.map((n) => [n.value, n.col])).toEqual([[1, 0], [2, 1]]);
    expect(before.pointers).toEqual({ head: 'a', curr: 'b' });
    const after = frames[1].items[0] as LinkedItem;
    expect(after.nodes.find((n) => n.id === 'b')?.col).toBe(1);
    expect(after.next).toEqual({ b: 'a', a: null });
  });

  it('shows the whole tree during recursion and points at the current subtree', () => {
    const tree = {
      r: { k: 'obj' as const, type: 'TreeNode', f: { val: 2, left: { r: 'x' }, right: null } },
      x: { k: 'obj' as const, type: 'TreeNode', f: { val: 1, left: null, right: null } },
    };
    const [frame] = autoFrames([
      {
        line: 4, event: 'line', heap: tree,
        stack: [
          { method: 'depth', line: 4, locals: { root: { r: 'x' } } },
          { method: 'depth', line: 5, locals: { root: { r: 'r' } } },
        ],
      },
    ]);
    const item = frame.items[0] as TreeItem;
    expect(item.root).toBe('r');
    expect(item.nodes.r.children).toEqual(['x', null]);
    expect(item.pointers).toEqual({ root: 'x' });
  });
});
