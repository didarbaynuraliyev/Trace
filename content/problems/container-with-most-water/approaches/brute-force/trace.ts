import type { Frame, TraceFn, Viz } from '@viz';

const LIMIT = 1500;

function* capped<R>(steps: Generator<Frame, R, void>): Generator<Frame, R, void> {
  let shown = 0;
  let last: Frame | null = null;
  for (;;) {
    const step = steps.next();
    if (step.done) {
      if (last) yield last;
      return step.value;
    }
    if (shown < LIMIT) {
      shown++;
      yield step.value;
    } else {
      last = step.value;
    }
  }
}

function* run({ height }: { height: number[] }, v: Viz): Generator<Frame, number, void> {
  const n = height.length;
  const bars = v.array('height', height, { style: 'bars' });
  const vars = v.vars();
  let best = 0;
  let bestI = -1;
  let bestJ = -1;
  let pairs = 0;

  const water = (from: number, to: number, level: number) => {
    for (let k = 0; k < n; k++) bars.fill(k, k >= from && k <= to ? level : 0);
  };
  const paintBest = () => {
    for (let k = 0; k < n; k++) {
      bars.keep(k, k === bestI || k === bestJ ? 'found' : k < bestI ? null : null);
    }
  };

  vars.set('area', 0).set('best', 0).set('pairs', 0);
  yield v.frame(3, `Measure every pair of walls (i, j) with i < j: ${ (n * (n - 1)) / 2 } containers in all.`);

  for (let i = 0; i < n; i++) {
    for (let j = i + 1; j < n; j++) {
      const level = Math.min(height[i], height[j]);
      const area = level * (j - i);
      pairs++;
      water(i, j, level);
      bars.pointer('i', i).pointer('j', j).range(i, j);
      vars.set('area', area).set('pairs', pairs).mark('area', 'active').mark('pairs', 'active');

      if (area > best) {
        best = area;
        bestI = i;
        bestJ = j;
        paintBest();
        bars.mark(i, 'found').mark(j, 'found');
        vars.set('best', best).mark('best', 'found');
        yield v.frame(7, `Pair (${i}, ${j}): min(${height[i]}, ${height[j]}) × ${j - i} = ${area}, a new best container.`);
      } else {
        const hopeless = height[i] * (n - 1 - i) <= best;
        bars.mark(i, hopeless ? 'bad' : 'active').mark(j, hopeless ? 'bad' : 'compare');
        yield v.frame(
          6,
          hopeless
            ? `Pair (${i}, ${j}) holds ${area} ≤ ${best}. Even at max width from i=${i}, height ${height[i]} could never beat ${best}, yet brute force checks every j.`
            : `Pair (${i}, ${j}): min(${height[i]}, ${height[j]}) × ${j - i} = ${area}, no better than ${best}.`,
        );
      }
    }
    if (i !== bestI && i !== bestJ) bars.keep(i, 'done');
  }

  bars.pointer('i', null).pointer('j', null).range(null);
  for (let k = 0; k < n; k++) bars.keep(k, k === bestI || k === bestJ ? 'found' : null);
  if (bestI >= 0) water(bestI, bestJ, Math.min(height[bestI], height[bestJ]));
  vars.mark('pairs', 'active');
  yield v.frame(
    10,
    `Checked all ${pairs} pairs; best container holds ${best}. Two pointers would check only ${n - 1} containers.`,
    'aha',
  );
  return best;
}

const trace: TraceFn<{ height: number[] }> = (input, v) => capped(run(input, v));

export default trace;
