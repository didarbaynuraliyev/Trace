import type { Frame, TraceFn } from '@viz';

const LIMIT = 1500;

const trace: TraceFn<{ points: number[][]; k: number }> = function* ({ points, k }, v) {
  const fmt = (p: number[]) => `(${p[0]},${p[1]})`;
  const dist = (p: number[]) => p[0] * p[0] + p[1] * p[1];

  const pts = points.map((p) => [...p]);
  const arr = v.array(
    'points  (partitioned in place)',
    pts.map((p) => `${fmt(p)}:${dist(p)}`),
  );
  const vars = v.vars();

  let comps = 0;
  let frames = 0;
  const emit = function* (line: number, note: string): Generator<Frame, void, void> {
    if (frames < LIMIT) {
      frames++;
      yield v.frame(line, note);
    }
  };

  const swap = (i: number, j: number) => {
    const tmp = pts[i];
    pts[i] = pts[j];
    pts[j] = tmp;
    arr.setAll(pts.map((p) => `${fmt(p)}:${dist(p)}`));
  };

  let lo = 0;
  let hi = pts.length - 1;
  vars.set('k', k).set('lo', lo).set('hi', hi).set('comparisons', 0);
  yield* emit(3, `Partition points in place until index k = ${k} splits the k closest from the rest (mutates input)`);

  while (lo < hi) {
    const mid = (lo + hi) >>> 1;
    swap(mid, hi);
    const pivotDist = dist(pts[hi]);
    arr.range(lo, hi).pointer('lo', lo).pointer('hi', hi).mark(hi, 'compare');
    vars.set('pivot d²', pivotDist);
    yield* emit(
      21,
      `Pick midpoint pivot ${fmt(pts[hi])} (d²=${pivotDist}) and move it to hi = ${hi}`,
    );

    let store = lo;
    for (let i = lo; i < hi; i++) {
      comps++;
      const d = dist(pts[i]);
      vars.set('comparisons', comps);
      arr.pointer('store', store).pointer('i', i).mark(i, 'active').mark(hi, 'compare');
      if (d <= pivotDist) {
        swap(store, i);
        arr.mark(store, 'found');
        yield* emit(25, `${fmt(pts[store])} has d²=${d} ≤ ${pivotDist}: swap to store = ${store}`);
        store++;
      } else {
        yield* emit(24, `${fmt(pts[i])} has d²=${d} > ${pivotDist}: leave on the far side`);
      }
    }

    swap(store, hi);
    const p = store;
    arr.pointer('store', null).pointer('i', null).pointer('p', p).mark(p, 'found');
    yield* emit(30, `Place pivot at p = ${p}: indices [0..${p}] are ≤ d²=${pivotDist}`);

    if (p === k) {
      arr.pointer('p', null);
      break;
    } else if (p < k) {
      for (let idx = lo; idx <= p; idx++) arr.keep(idx, 'found');
      lo = p + 1;
      vars.set('lo', lo);
      yield* emit(10, `p = ${p} < k = ${k}: first ${p + 1} points are locked in; narrow to [${lo}..${hi}]`);
    } else {
      for (let idx = p; idx <= hi; idx++) arr.keep(idx, 'muted');
      hi = p - 1;
      vars.set('hi', hi);
      yield* emit(12, `p = ${p} > k = ${k}: discard [${p}..${pts.length - 1}] and narrow to [${lo}..${hi}]`);
    }
    arr.pointer('p', null);
  }

  arr.range(null).pointer('lo', null).pointer('hi', null);
  for (let i = 0; i < pts.length; i++) arr.keep(i, i < k ? 'found' : 'muted');
  const ans = pts.slice(0, k);
  yield v.frame(
    15,
    `Return first k = ${k} points (${comps} comparisons; O(n) average, O(n²) worst case on adversarial pivots, mutates input)`,
  );
  return ans;
};

export default trace;
