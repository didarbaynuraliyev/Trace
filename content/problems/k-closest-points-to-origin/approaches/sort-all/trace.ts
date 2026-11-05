import type { Frame, TraceFn } from '@viz';

const LIMIT = 1500;

const trace: TraceFn<{ points: number[][]; k: number }> = function* ({ points, k }, v) {
  const fmt = (p: number[]) => `(${p[0]},${p[1]})`;
  const dist = (p: number[]) => p[0] * p[0] + p[1] * p[1];

  const arr = v.array(
    'copy  (point : d²)',
    points.map((p) => `${fmt(p)}:${dist(p)}`),
  );
  const out = v.array('result', new Array(k).fill(null));
  const vars = v.vars();

  let frames = 0;
  const emit = function* (line: number, note: string): Generator<Frame, void, void> {
    if (frames < LIMIT) {
      frames++;
      yield v.frame(line, note);
    }
  };

  const copy = points.map((p) => [...p]);
  vars.set('n', copy.length).set('k', k);
  yield* emit(3, `Copy all ${copy.length} points (even though only the closest k = ${k} are needed)`);

  let shifts = 0;
  for (let i = 1; i < copy.length; i++) {
    const key = copy[i];
    const keyD = dist(key);
    let j = i - 1;
    if (dist(copy[j]) > keyD) {
      while (j >= 0 && dist(copy[j]) > keyD) {
        copy[j + 1] = copy[j];
        shifts++;
        j--;
      }
      copy[j + 1] = key;
      arr.setAll(copy.map((p) => `${fmt(p)}:${dist(p)}`)).mark(j + 1, 'active');
      vars.set('sort moves', shifts).mark('sort moves', 'bad');
      yield* emit(
        4,
        `Arrays.sort: TimSort inserts ${fmt(key)} (d²=${keyD}) at index ${j + 1} (sorting all ${copy.length} points in O(n log n))`,
      );
    }
  }

  if (shifts === 0) {
    copy.sort((a, b) => dist(a) - dist(b));
    arr.setAll(copy.map((p) => `${fmt(p)}:${dist(p)}`));
    yield* emit(4, `Arrays.sort checks all ${copy.length} squared distances in O(n log n)`);
  }

  for (let i = k; i < copy.length; i++) arr.keep(i, 'bad');
  const ans = copy.slice(0, k);
  for (let i = 0; i < k; i++) {
    arr.keep(i, 'found');
    out.set(i, fmt(ans[i])).keep(i, 'found').mark(i, 'found');
  }

  yield v.frame(
    5,
    `Return first k = ${k} points (sorted all ${copy.length} points; ${copy.length - k} trailing sorted slots went unused)`,
  );
  return ans;
};

export default trace;
