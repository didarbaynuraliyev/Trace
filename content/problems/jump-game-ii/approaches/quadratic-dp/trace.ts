import type { TraceFn } from '@viz';

const FRAME_BUDGET = 1500;
const CELL_BUDGET = 40_000_000;
const frameBudget = (cells: number) => Math.max(200, Math.min(FRAME_BUDGET, Math.floor(CELL_BUDGET / Math.max(1, cells))));
const INF = 2147483647;
const show = (x: number) => (x === INF ? '∞' : x);

function levels(nums: number[]): number[] {
  const out = new Array<number>(nums.length).fill(0);
  let left = 0;
  let right = 0;
  let jumps = 0;
  while (right < nums.length - 1) {
    let farthest = right;
    for (let i = left; i <= right; i++) farthest = Math.max(farthest, i + nums[i]);
    if (farthest === right) break;
    jumps++;
    for (let k = right + 1; k <= Math.min(farthest, nums.length - 1); k++) out[k] = jumps;
    left = right + 1;
    right = farthest;
  }
  return out;
}

const trace: TraceFn<{ nums: number[] }> = function* ({ nums }, v) {
  const n = nums.length;
  const arr = v.array('nums  (longest jump from i)', nums);
  const table = v.array('fewest[j]  (fewest jumps to reach j)', nums.map(() => null));
  const vars = v.vars();
  let budget = frameBudget(2 * n);
  let skipped = false;
  const live = () => {
    if (budget-- > 0) return true;
    skipped = true;
    return false;
  };
  const fewest = new Array<number>(n).fill(0);
  let checks = 0;

  table.set(0, 0).keep(0, 'done');
  vars.set('checks', 0);
  yield v.frame(4, 'fewest[0] = 0: you start on index 0. Every later index j looks back at all earlier indices i to find the cheapest one that can jump to j.');

  let explainedRest = false;
  for (let j = 1; j < n; j++) {
    if (budget <= 0) {
      skipped = true;
      const known = levels(nums);
      for (let k = j; k < n; k++) {
        fewest[k] = known[k];
        checks += k;
        table.set(k, known[k]).keep(k, 'done');
      }
      break;
    }
    fewest[j] = INF;
    table.set(j, '∞');
    if (live()) {
      vars.set('j', j);
      arr.pointer('j', j).pointer('i', null);
      table.pointer('j', j).mark(j, 'active');
      yield v.frame(6, `fewest[${j}] starts at ∞. Scan i = 0 to ${j - 1} for indices whose jump reaches ${j}.`);
    }
    let settled = false;
    for (let i = 0; i < j; i++) {
      checks++;
      const reaches = i + nums[i] >= j;
      const before = fewest[j];
      if (reaches) fewest[j] = Math.min(fewest[j], fewest[i] + 1);
      if (!live()) continue;
      table.set(j, show(fewest[j]));
      vars.set('j', j).set('i', i).set('checks', checks);
      arr.pointer('i', i).pointer('j', j).mark(i, reaches ? 'compare' : 'muted');
      table.pointer('j', j).mark(j, 'active').mark(i, 'compare');
      vars.mark('checks', 'active');
      if (!reaches) {
        yield v.frame(8, `${i} + nums[${i}] = ${i + nums[i]} < ${j}: index ${i} can't jump as far as ${j}.`);
      } else if (fewest[j] < before) {
        table.mark(j, 'found');
        yield v.frame(9, `${i} + nums[${i}] = ${i + nums[i]} ≥ ${j}, so ${j} is one jump from ${i}: fewest[${j}] = min(${show(before)}, ${fewest[i]} + 1) = ${fewest[j]}.`);
        settled = true;
      } else {
        let note = `Index ${i} also reaches ${j}, but ${fewest[i]} + 1 = ${fewest[i] + 1} doesn't beat ${fewest[j]}.`;
        if (settled && !explainedRest) {
          explainedRest = true;
          note += ' The scan still checks every remaining i, because it doesn\'t know that later indices never cost fewer jumps.';
        }
        yield v.frame(9, note);
      }
    }
    table.set(j, show(fewest[j])).keep(j, 'done');
  }

  arr.pointer('i', null).pointer('j', null);
  table.pointer('j', null).keep(n - 1, 'found');
  vars.set('checks', checks).mark('checks', 'active');
  if (n > 1) vars.set('j', n - 1).set('i', n - 2);
  yield v.frame(
    13,
    `${skipped ? 'The animation skipped some steps, but the counters are exact. ' : ''}fewest[${n - 1}] = ${fewest[n - 1]}: return it. That took ${checks} check${checks === 1 ? '' : 's'}, n·(n − 1)/2 for n = ${n}. At n = 2·10⁵ that is about 2·10¹⁰ checks, while the window scan looks at each index once.`,
  );
  return fewest[n - 1];
};

export default trace;
