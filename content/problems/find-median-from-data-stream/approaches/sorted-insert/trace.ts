import type { Frame, TraceFn } from '@viz';

const LIMIT = 1500;

interface Input {
  ops: string[];
  args: number[][];
}

const fmt = (x: number) => (Number.isInteger(x) ? x.toFixed(1) : String(x));

const trace: TraceFn<Input> = function* ({ ops, args }, v) {
  const calls = v.array(
    'calls',
    ops.map((op, i) => (i === 0 ? 'new' : op === 'addNum' ? `add(${args[i][0]})` : 'median')),
  );
  const list = v.array('sorted  (ascending)', [] as number[]);
  const vars = v.vars();

  const sorted: number[] = [];
  const out: (number | null)[] = [null];
  let shifted = 0;
  let frames = 0;

  const emit = function* (line: number, note: string): Generator<Frame, void, void> {
    if (frames < LIMIT) {
      frames++;
      yield v.frame(line, note);
    }
  };

  calls.pointer('op', 0).keep(0, 'done');
  vars.set('elements shifted', 0);
  yield* emit(5, 'Keep sorted in ascending order at all times via binary search + ArrayList insert');

  for (let i = 1; i < ops.length; i++) {
    calls.pointer('op', i).mark(i, 'active');

    if (ops[i] === 'addNum') {
      const num = args[i][0];
      let lo = 0;
      let hi = sorted.length;
      while (lo < hi) {
        const mid = (lo + hi) >>> 1;
        if (sorted[mid] < num) lo = mid + 1;
        else hi = mid;
      }
      const moved = sorted.length - lo;
      shifted += moved;
      sorted.splice(lo, 0, num);
      list.setAll([...sorted]).mark(lo, 'active');
      for (let j = lo + 1; j < sorted.length; j++) list.mark(j, 'bad');
      vars
        .set('elements shifted', shifted)
        .mark('elements shifted', moved > 0 ? 'bad' : 'active');
      out.push(null);
      yield* emit(
        19,
        moved > 0
          ? `addNum(${num}): binary-search index ${lo}, then shift ${moved} element${moved === 1 ? '' : 's'} right (O(n) shift)`
          : `addNum(${num}): binary-search index ${lo} at tail (0 shifts this time)`,
      );
    } else {
      const n = sorted.length;
      let med: number;
      if (n % 2 === 1) {
        const mid = n >> 1;
        med = sorted[mid];
        list.mark(mid, 'found');
        vars.set('median', fmt(med)).mark('median', 'found');
        yield* emit(25, `findMedian(): odd size ${n} → sorted[${mid}] = ${fmt(med)} in O(1)`);
      } else {
        const r = n >> 1;
        const l = r - 1;
        med = (sorted[l] + sorted[r]) / 2;
        list.mark([l, r], 'found');
        vars.set('median', fmt(med)).mark('median', 'found');
        yield* emit(27, `findMedian(): even size ${n} → (${sorted[l]} + ${sorted[r]}) / 2 = ${fmt(med)} in O(1)`);
      }
      out.push(med);
    }

    calls.keep(i, 'done');
  }

  calls.pointer('op', null);
  if (shifted > 0) vars.mark('elements shifted', 'bad');
  yield v.frame(
    27,
    `Finished (${shifted} elements shifted across addNum calls; ~5·10⁹ array moves on a descending stream of 10⁵)`,
  );
  return out;
};

export default trace;
