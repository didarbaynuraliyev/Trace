import type { Frame, TraceFn } from '@viz';

const LIMIT = 1500;

const trace: TraceFn<{ stones: number[] }> = function* ({ stones }, v) {
  const pile = v.array('pile  (kept sorted)', [...stones]);
  const vars = v.vars();

  const arr = [...stones];
  let shifted = 0;
  let frames = 0;

  const emit = function* (line: number, note: string): Generator<Frame, void, void> {
    if (frames < LIMIT) {
      frames++;
      yield v.frame(line, note);
    }
  };

  vars.set('elements shifted', 0);
  arr.sort((a, b) => a - b);
  pile.setAll([...arr]);
  yield* emit(7, `Sort pile once up front: [${arr.join(', ')}]`);

  while (arr.length > 1) {
    pile.mark([arr.length - 2, arr.length - 1], 'active');
    const heaviest = arr.pop()!;
    const second = arr.pop()!;
    const diff = heaviest - second;
    pile.setAll([...arr]);
    vars.set('heaviest', heaviest).set('second', second).set('diff', diff);
    yield* emit(
      11,
      `Pop two heaviest from the tail: ${heaviest} − ${second} = ${diff}`,
    );

    if (diff > 0) {
      let lo = 0;
      let hi = arr.length;
      while (lo < hi) {
        const mid = (lo + hi) >>> 1;
        if (arr[mid] < diff) lo = mid + 1;
        else hi = mid;
      }
      const moved = arr.length - lo;
      shifted += moved;
      arr.splice(lo, 0, diff);
      pile.setAll([...arr]).mark(lo, 'active');
      for (let j = lo + 1; j < arr.length; j++) pile.mark(j, 'bad');
      vars.set('elements shifted', shifted).mark('elements shifted', moved > 0 ? 'bad' : 'active');
      yield* emit(
        23,
        moved > 0
          ? `Binary-search spot ${lo} for ${diff} and shift ${moved} heavier stone${moved === 1 ? '' : 's'} right (O(n) array shift)`
          : `Insert ${diff} at index ${lo} (tail of pile, 0 shifts this round)`,
      );
    }
  }

  const ans = arr.length === 0 ? 0 : arr[0];
  if (arr.length === 1) pile.mark(0, 'found').keep(0, 'found');
  if (shifted > 0) vars.mark('elements shifted', 'bad');
  yield v.frame(
    26,
    `Return ${ans} (sorted once, then shifted ${shifted} element${shifted === 1 ? '' : 's'} across insertions; O(n²) worst case)`,
  );
  return ans;
};

export default trace;
