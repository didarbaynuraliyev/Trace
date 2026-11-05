import type { TraceFn } from '@viz';

const FRAME_BUDGET = 1500;
const plural = (k: number, word: string) => `${k} ${word}${k === 1 ? '' : 's'}`;

const trace: TraceFn<{ nums: number[] }> = function* ({ nums }, v) {
  const n = nums.length;
  const arr = v.array('nums', nums);
  const vars = v.vars();
  let budget = FRAME_BUDGET;
  const live = () => budget-- > 0;
  let comparisons = 0;
  vars.set('comparisons', comparisons);
  yield v.frame(
    3,
    `Take each value in turn and count how often it occurs by scanning all ${plural(n, 'number')}. The first value counted exactly once is the answer.`,
  );

  const counted = new Set<number>();
  for (let i = 0; i < n; i++) {
    let count = 0;
    arr.pointer('i', i).pointer('j', null);
    vars.set('i', i).set('nums[i]', nums[i]).set('count', count);
    if (live()) {
      arr.mark(i, 'active');
      vars.mark('count', 'active');
      yield v.frame(
        4,
        i === 0
          ? `Count nums[0] = ${nums[0]}: start at count = 0 and compare it with every number, itself included.`
          : counted.has(nums[i])
            ? `${nums[i]} was already counted at an earlier index, but nothing is remembered between scans, so count it again from 0.`
            : `Start over at count = 0 for nums[${i}] = ${nums[i]}. The ${n} comparisons for index ${i - 1} are thrown away.`,
      );
    }

    for (let j = 0; j < n; j++) {
      comparisons++;
      const same = nums[j] === nums[i];
      if (same) count++;
      if (!live()) continue;
      vars.set('j', j).set('count', count).set('comparisons', comparisons);
      arr.pointer('j', j).mark(i, 'active').mark(j, same ? 'found' : 'bad');
      vars.mark('comparisons', 'active');
      if (same) vars.mark('count', 'active');
      yield v.frame(
        same ? 7 : 6,
        same
          ? j === i
            ? `nums[${j}] is nums[${i}] itself: count = ${count}.`
            : `nums[${j}] = ${nums[j]} matches: count = ${count}.`
          : `nums[${j}] = ${nums[j]} ≠ ${nums[i]}: a comparison that finds nothing.`,
      );
    }

    counted.add(nums[i]);
    arr.pointer('j', null);
    vars.set('j', n - 1).set('count', count).set('comparisons', comparisons);
    if (count === 1) {
      arr.pointer('i', null).keep(i, 'found');
      vars.mark('count', 'found').mark('comparisons', 'active');
      yield v.frame(
        11,
        `${budget < 0 ? 'The animation skipped the scans in between, which all look the same. ' : ''}count = 1: ${nums[i]} has no partner, so return it. That took ${plural(comparisons, 'comparison')}: ${plural(i + 1, 'scan')} of all ${plural(n, 'number')}. At n = 3·10⁵ with the lone value last, it is about 9·10¹⁰.`,
      );
      return nums[i];
    }
    arr.keep(i, 'done');
    if (live()) {
      vars.mark('count', 'bad');
      yield v.frame(
        10,
        `count = ${count}, not 1: ${nums[i]} has a partner. A full scan of ${plural(n, 'number')} just to rule out one index.`,
      );
    }
  }

  arr.pointer('i', null);
  yield v.frame(14, `No value occurred exactly once, which the problem rules out. Return 0 after ${plural(comparisons, 'comparison')}.`);
  return 0;
};

export default trace;
