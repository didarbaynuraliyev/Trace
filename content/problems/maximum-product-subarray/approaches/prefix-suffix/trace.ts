import type { TraceFn } from '@viz';

const FRAME_BUDGET = 1500;
const GRID_LIMIT = 40;
const p = (k: number) => (k < 0 ? `(${k})` : String(k));

const trace: TraceFn<{ nums: number[] }> = function* ({ nums }, v) {
  const n = nums.length;
  const arr = v.array('nums', nums);
  const table =
    n <= GRID_LIMIT
      ? v.grid(
          'products so far  (only the newest one in each row is kept)',
          [new Array<null>(n).fill(null), new Array<null>(n).fill(null)],
          { rowLabels: ['prefix →', '← suffix'], colLabels: nums.map((_, i) => String(i)) },
        )
      : null;
  const vars = v.vars();
  const span = (a: number, b: number) => (a === b ? `nums[${a}]` : `nums[${a}..${b}]`);
  let budget = FRAME_BUDGET;
  const live = () => budget-- > 0;
  let best = nums[0];
  let prefix = 1;
  let suffix = 1;
  let prefixFrom = 0;
  let suffixTo = n - 1;
  let bestBlock: [number, number] = [0, 0];
  let bestCell: [number, number] | null = null;
  const keepBest = () => {
    for (let k = 0; k < n; k++) arr.keep(k, k >= bestBlock[0] && k <= bestBlock[1] ? 'found' : null);
  };

  keepBest();
  vars.set('prefix', prefix).set('suffix', suffix).set('best', best);
  yield v.frame(
    6,
    `best starts at nums[0] = ${best}. The idea: without zeros every |x| ≥ 1, so a longer block is never smaller in size, only its sign can flip. The best block of a zero-free stretch therefore runs to one of its ends: it's a prefix or a suffix.`,
  );

  for (let i = 0; i < n; i++) {
    const k = n - 1 - i;
    const prefixBefore = prefix;
    const suffixBefore = suffix;
    prefix = Math.imul(prefix, nums[i]);
    suffix = Math.imul(suffix, nums[k]);
    vars.set('prefix', prefix).set('suffix', suffix);
    if (table) table.set(0, i, prefix).set(1, k, suffix);
    if (live()) {
      arr.pointer('i', i).pointer('n−1−i', k).mark(i, 'active').mark(k, 'active');
      if (table) table.mark(0, i, 'active').mark(1, k, 'active');
      vars.mark('prefix', 'active').mark('suffix', 'active');
      yield v.frame(
        9,
        `From the left: prefix = ${prefixBefore}·${p(nums[i])} = ${prefix}, the product of ${span(prefixFrom, i)}. From the right: suffix = ${suffixBefore}·${p(nums[k])} = ${suffix}, the product of ${span(k, suffixTo)}.`,
      );
    }

    const previous = best;
    best = Math.max(best, Math.max(prefix, suffix));
    if (best > previous) {
      const fromPrefix = prefix === best;
      bestBlock = fromPrefix ? [prefixFrom, i] : [k, suffixTo];
      if (table && bestCell) table.keep(bestCell[0], bestCell[1], null);
      bestCell = fromPrefix ? [0, i] : [1, k];
      if (table) table.keep(bestCell[0], bestCell[1], 'found');
      keepBest();
      vars.set('best', best);
    }
    if (live()) {
      if (best > previous) {
        vars.mark('best', 'found');
        const which = prefix === best ? 'prefix' : 'suffix';
        yield v.frame(
          10,
          `max(${previous}, ${prefix}, ${suffix}) = ${best}: the ${which} ${span(bestBlock[0], bestBlock[1])} is the best block so far.`,
        );
      } else {
        vars.mark('best', 'compare');
        yield v.frame(10, `Neither ${prefix} nor ${suffix} beats best = ${best}.`);
      }
    }

    if (prefix === 0) {
      prefix = 1;
      prefixFrom = i + 1;
      vars.set('prefix', prefix);
      if (live()) {
        arr.pointer('i', i).mark(i, 'bad');
        vars.mark('prefix', 'active');
        yield v.frame(
          12,
          `prefix is 0: every block that reaches past nums[${i}] = ${nums[i]} has product 0, so start a new stretch after it with prefix = 1.`,
        );
      }
    }
    if (suffix === 0) {
      suffix = 1;
      suffixTo = k - 1;
      vars.set('suffix', suffix);
      if (live()) {
        arr.pointer('n−1−i', k).mark(k, 'bad');
        vars.mark('suffix', 'active');
        yield v.frame(
          15,
          `suffix is 0: every block that reaches back past nums[${k}] = ${nums[k]} has product 0, so start a new stretch before it with suffix = 1.`,
        );
      }
    }
  }

  arr.pointer('i', null).pointer('n−1−i', null).range(bestBlock[0], bestBlock[1]);
  vars.mark('best', 'found');
  const skipped = budget < 0 ? 'The animation skipped the later steps, which follow the same pattern. ' : '';
  yield v.frame(
    18,
    `${skipped}best = ${best}, from ${span(bestBlock[0], bestBlock[1])}. Every prefix and every suffix of each zero-free stretch was tried in one loop with O(1) memory. It needs |x| ≥ 1, though: for [0.5, 4, 0.5] the best block, 4, is neither a prefix nor a suffix.`,
  );
  return best;
};

export default trace;
