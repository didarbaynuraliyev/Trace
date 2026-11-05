import type { TraceFn } from '@viz';

const NAMES = ['a', 'b', 'c'];
const FRAME_BUDGET = 1500;
const CELL_BUDGET = 40_000_000;
const frameBudget = (cells: number) => Math.max(200, Math.min(FRAME_BUDGET, Math.floor(CELL_BUDGET / Math.max(1, cells))));
const plural = (k: number, word: string) => `${k.toLocaleString('en-US')} ${word}${k === 1 ? '' : 's'}`;

const trace: TraceFn<{ triplets: number[][]; target: number[] }> = function* ({ triplets, target }, v) {
  const n = triplets.length;
  const grid = v.grid('triplets', triplets, { rowLabels: triplets.map((_, i) => `${i}`), colLabels: NAMES });
  const goal = v.array('target', target);
  const merged = v.array('merged  (max of triplets i, j and k)', [null, null, null]);
  const vars = v.vars();
  let budget = frameBudget(3 * n + 6);
  const live = () => budget-- > 0;
  const show = (t: readonly number[]) => `[${t.join(', ')}]`;
  const unsafe = triplets.map((t) => [0, 1, 2].some((p) => t[p] > target[p]));
  const combinations = ((n + 2) * (n + 1) * n) / 6;
  let tried = 0;
  let doomed = 0;
  let explainedDoom = false;
  let explainedRepeat = false;
  const skipped = () => (budget < 0 ? 'The animation skipped some steps, but the counters are exact. ' : '');

  vars.set('combinations tried', 0).set('doomed', 0);
  yield v.frame(
    3,
    `A merged triplet is the maximum of some group of triplets, and one triplet per position is enough to supply the target's value there. So this version tries every combination of three, i ≤ j ≤ k, with repeats so that one or two triplets count too: ${plural(combinations, 'combination')} for ${plural(n, 'triplet')}.`,
  );

  for (let i = 0; i < n; i++) {
    for (let j = i; j < n; j++) {
      for (let k = j; k < n; k++) {
        const rows = [...new Set([i, j, k])];
        const repeat = i < j && j === k;
        const m = [0, 1, 2].map((p) => Math.max(triplets[i][p], Math.max(triplets[j][p], triplets[k][p])));
        const match = m.every((x, p) => x === target[p]);
        const culprit = rows.find((r) => unsafe[r]);
        tried++;
        if (culprit !== undefined) doomed++;
        vars.set('i', i).set('j', j).set('k', k).set('combinations tried', tried).set('doomed', doomed);
        merged.setAll(m);

        if (live()) {
          for (const r of rows) for (let p = 0; p < 3; p++) grid.mark(r, p, triplets[r][p] > target[p] ? 'bad' : 'active');
          for (let p = 0; p < 3; p++) merged.mark(p, m[p] === target[p] ? 'found' : m[p] > target[p] ? 'bad' : 'compare');
          goal.mark([0, 1, 2], 'compare');
          vars.mark('combinations tried', 'active');
          if (culprit !== undefined) vars.mark('doomed', 'bad');
          const who = rows.length === 1
            ? `Triplet ${i} alone`
            : rows.length === 2
              ? `Triplets ${rows[0]} and ${rows[1]}`
              : `Triplets ${i}, ${j} and ${k}`;
          const misses = [0, 1, 2]
            .filter((p) => m[p] !== target[p])
            .map((p) => `${NAMES[p]} = ${m[p]} is ${m[p] > target[p] ? 'above' : 'below'} ${target[p]}`);
          let note = match
            ? `${who}: merged = ${show(m)}, exactly the target.`
            : `${who}: merged = ${show(m)}, not the target: ${misses.join(', ')}.`;
          if (repeat && !explainedRepeat) {
            explainedRepeat = true;
            note += ` These are the same two triplets as (${i}, ${i}, ${k}) earlier: with repeats allowed, every pair is tried twice.`;
          }
          if (culprit !== undefined && !explainedDoom) {
            explainedDoom = true;
            note += ` Triplet ${culprit} = ${show(triplets[culprit])} overshoots the target, so every combination that contains it is doomed, yet each one is still tried.`;
          }
          yield v.frame(11, note);
        }

        if (match) {
          for (const r of rows) for (let p = 0; p < 3; p++) grid.keep(r, p, 'found');
          merged.keep([0, 1, 2], 'found');
          goal.keep([0, 1, 2], 'found');
          vars.mark('combinations tried', 'active');
          yield v.frame(
            12,
            `${skipped()}Return true after ${plural(tried, 'combination')}. A match early in the order ends the search quickly, but when the answer is false every one of the ${plural(combinations, 'combination')} is tried. At n = 10⁵ that is about 1.7·10¹⁴, while the greedy reads each triplet once.`,
          );
          return true;
        }
      }
    }
  }

  merged.setAll([null, null, null]);
  vars.mark('combinations tried', 'active').mark('doomed', 'bad');
  yield v.frame(
    17,
    `${skipped()}No combination equals the target, so return false. That took all ${plural(tried, 'combination')}, ${doomed.toLocaleString('en-US')} of them doomed from the start by a triplet that overshoots. At n = 10⁵ it would be about 1.7·10¹⁴ combinations; the greedy throws out an overshooting triplet with one check and reads each triplet once.`,
  );
  return false;
};

export default trace;
