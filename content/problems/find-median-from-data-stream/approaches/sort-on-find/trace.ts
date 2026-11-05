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
  const list = v.array('values', [] as number[]);
  const vars = v.vars();

  const values: number[] = [];
  const out: (number | null)[] = [null];
  let totalSorted = 0;
  let frames = 0;

  const emit = function* (line: number, note: string): Generator<Frame, void, void> {
    if (frames < LIMIT) {
      frames++;
      yield v.frame(line, note);
    }
  };

  calls.pointer('op', 0).keep(0, 'done');
  vars.set('elements sorted', 0);
  yield* emit(5, 'Append in O(1) on addNum, and re-sort the entire list on every findMedian');

  for (let i = 1; i < ops.length; i++) {
    calls.pointer('op', i).mark(i, 'active');

    if (ops[i] === 'addNum') {
      const num = args[i][0];
      values.push(num);
      list.push(num).mark(values.length - 1, 'active');
      out.push(null);
      yield* emit(9, `addNum(${num}): append to end of values (size = ${values.length})`);
    } else {
      values.sort((a, b) => a - b);
      totalSorted += values.length;
      list.setAll([...values]);
      for (let j = 0; j < values.length; j++) list.mark(j, 'bad');
      vars.set('elements sorted', totalSorted).mark('elements sorted', 'bad');
      yield* emit(
        13,
        `findMedian(): Collections.sort(values) sorts all ${values.length} elements again (${totalSorted} elements pushed through sort so far)`,
      );

      const n = values.length;
      let med: number;
      if (n % 2 === 1) {
        const mid = n >> 1;
        med = values[mid];
        list.mark(mid, 'found');
        vars.set('median', fmt(med)).mark('median', 'found');
        yield* emit(16, `Odd size ${n}: return values[${mid}] = ${fmt(med)}`);
      } else {
        const r = n >> 1;
        const l = r - 1;
        med = (values[l] + values[r]) / 2;
        list.mark([l, r], 'found');
        vars.set('median', fmt(med)).mark('median', 'found');
        yield* emit(18, `Even size ${n}: return (${values[l]} + ${values[r]}) / 2 = ${fmt(med)}`);
      }
      out.push(med);
    }

    calls.keep(i, 'done');
  }

  calls.pointer('op', null);
  vars.mark('elements sorted', 'bad');
  yield v.frame(
    18,
    `Finished (${totalSorted} elements passed through sort; 10⁵ alternating calls take ~8·10¹⁰ ops → TLE)`,
  );
  return out;
};

export default trace;
