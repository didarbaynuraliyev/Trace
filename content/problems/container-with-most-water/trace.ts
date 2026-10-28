import type { TraceFn } from '@viz';

const trace: TraceFn<{ height: number[] }> = function* ({ height }, v) {
  const n = height.length;
  const bars = v.array('height', height, { style: 'bars' });
  const vars = v.vars();
  let l = 0;
  let r = n - 1;
  let best = 0;
  let bestL = -1;
  let bestR = -1;
  let labelled = false;

  const paint = () => {
    for (let k = 0; k < n; k++) {
      if (k === bestL || k === bestR) bars.keep(k, 'found');
      else bars.keep(k, k < l || k > r ? 'muted' : null);
    }
  };
  const water = (from: number, to: number, level: number) => {
    for (let k = 0; k < n; k++) bars.fill(k, k >= from && k <= to ? level : 0);
  };

  bars.pointer('l', l).pointer('r', r).range(l, r);
  vars.set('area', 0).set('best', 0);
  yield v.frame(5, 'Start with the widest container: l on the first wall, r on the last. Every container still possible lies between them.');

  while (l < r) {
    const level = Math.min(height[l], height[r]);
    const area = level * (r - l);
    const moveLeft = height[l] < height[r];
    water(l, r, level);
    vars.set('area', area).mark('area', 'active');
    bars.mark(moveLeft ? l : r, 'active').mark(moveLeft ? r : l, 'compare');
    yield v.frame(7, `Water can only rise to the shorter wall: min(${height[l]}, ${height[r]}) × width ${r - l} = ${area}.`);

    if (area > best) {
      best = area;
      bestL = l;
      bestR = r;
      paint();
      vars.set('best', best).mark('best', 'found');
      yield v.frame(8, `${area} is the most water so far, so this container becomes the best.`);
    }

    const label = labelled ? undefined : 'insight';
    labelled = true;
    water(0, -1, 0);
    if (moveLeft) {
      const dropped = height[l];
      l++;
      paint();
      bars.pointer('l', l).range(l, r).mark(l - 1, 'bad');
      yield v.frame(10, `The left wall (${dropped}) is shorter. Any narrower container keeping it is still capped at ${dropped}, so ${area} was its best. Drop it.`, label);
    } else {
      const dropped = height[r];
      r--;
      paint();
      bars.pointer('r', r).range(l, r).mark(r + 1, 'bad');
      const why = height[l] === dropped
        ? `Both walls are ${dropped}. Any narrower container keeping either one is still capped at ${dropped}, so dropping r loses nothing.`
        : `The right wall (${dropped}) is shorter. Any narrower container keeping it is still capped at ${dropped}, so ${area} was its best. Drop it.`;
      yield v.frame(12, why, label);
    }
  }

  bars.pointer('l', null).pointer('r', null).range(null);
  for (let k = 0; k < n; k++) bars.keep(k, k === bestL || k === bestR ? 'found' : null);
  if (bestL >= 0) water(bestL, bestR, Math.min(height[bestL], height[bestR]));
  yield v.frame(15, `l and r met, so every wall has been ruled out. The best container holds ${best}.`, 'aha');
  return best;
};

export default trace;
