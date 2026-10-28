import type { TraceFn } from '@viz';

const NAMES = ['a', 'b', 'c'];

const trace: TraceFn<{ triplets: number[][]; target: number[] }> = function* ({ triplets, target }, v) {
  const n = triplets.length;
  const grid = v.grid('triplets', triplets, { rowLabels: triplets.map((_, i) => `${i}`), colLabels: NAMES });
  const goal = v.array('target', target);
  const merged = v.array('merged  (maximum of every safe triplet so far)', [0, 0, 0]);
  const best = [0, 0, 0];
  const show = (t: readonly number[]) => `[${t.join(', ')}]`;
  let labelled = false;
  let frames = 0;
  const room = () => frames++ < 1500;

  yield v.frame(
    3,
    'A merge takes maxima, so values only ever go up. merged collects the maximum of every triplet that is safe to use. It starts at 0, below every allowed value.',
  );

  for (let i = 0; i < n; i++) {
    const t = triplets[i];
    const over = [0, 1, 2].filter((k) => t[k] > target[k]);
    if (room()) {
      for (let k = 0; k < 3; k++) grid.mark(i, k, over.includes(k) ? 'bad' : 'active');
      goal.mark([0, 1, 2], 'compare');
      const checks = [0, 1, 2].map((k) => `${t[k]} ${t[k] > target[k] ? '>' : '≤'} ${target[k]}`).join(', ');
      yield v.frame(
        5,
        over.length > 0
          ? `Compare triplet ${i} with the target position by position: ${checks}. ${over.map((k) => NAMES[k]).join(' and ')} ${over.length === 1 ? 'is' : 'are'} too big.`
          : `Compare triplet ${i} with the target position by position: ${checks}. Nothing is too big.`,
      );
    }
    if (over.length > 0) {
      if (!room()) continue;
      for (let k = 0; k < 3; k++) {
        grid.keep(i, k, over.includes(k) ? 'bad' : 'muted');
        grid.mark(i, k, over.includes(k) ? 'bad' : 'active');
      }
      goal.mark(over, 'compare');
      const k = over[0];
      const label = !labelled ? 'insight' : undefined;
      labelled = true;
      yield v.frame(
        6,
        `Triplet ${i} = ${show(t)} has ${NAMES[k]} = ${t[k]}, above the target's ${target[k]}. Any triplet it is merged into would carry ${NAMES[k]} ≥ ${t[k]} forever, so it can never help build the target. Skip it.`,
        label,
      );
      continue;
    }

    const before = [...best];
    for (let k = 0; k < 3; k++) best[k] = Math.max(best[k], t[k]);
    if (!room()) continue;
    for (let k = 0; k < 3; k++) {
      grid.keep(i, k, t[k] === target[k] ? 'found' : 'done');
      grid.mark(i, k, 'active');
      merged.set(k, best[k]);
      if (best[k] === target[k]) merged.keep(k, 'found');
      if (best[k] !== before[k]) merged.mark(k, 'active');
    }
    goal.mark([0, 1, 2], 'compare');
    const newly = [0, 1, 2].filter((k) => best[k] === target[k] && before[k] !== target[k]).map((k) => NAMES[k]);
    const changed = [0, 1, 2].some((k) => best[k] !== before[k]);
    const gain = newly.length > 0
      ? ` Now ${newly.join(' and ')} ${newly.length === 1 ? 'matches' : 'match'} the target.`
      : changed ? '' : ' Nothing new, but no harm either.';
    yield v.frame(
      9,
      `Triplet ${i} is safe: merging it can't push anything past the target. merged = max(merged, ${show(t)}) = ${show(best)}.${gain}`,
    );
  }

  const missing = [0, 1, 2].filter((k) => best[k] !== target[k]);
  if (missing.length === 0) {
    merged.keep([0, 1, 2], 'found');
    goal.keep([0, 1, 2], 'found');
    yield v.frame(12, `merged = ${show(best)} equals the target. Merging the safe triplets one after another into the same slot builds it, so return true.`, 'aha');
    return true;
  }
  merged.keep(missing, 'bad');
  goal.keep(missing, 'bad');
  const names = missing.map((k) => NAMES[k]).join(' and ');
  yield v.frame(
    12,
    `merged = ${show(best)} falls short of ${show(target)} at ${names}. No safe triplet supplies the target value there, and the unsafe ones can never be used, so return false.`,
    'aha',
  );
  return false;
};

export default trace;
