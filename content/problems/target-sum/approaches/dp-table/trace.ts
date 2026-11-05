import type { TraceFn } from '@viz';

const FRAME_BUDGET = 1500;
const CELL_BUDGET = 5_000_000;

const signed = (x: number) => (x > 0 ? `+${x}` : x < 0 ? `−${-x}` : '0');

const trace: TraceFn<{ nums: number[]; target: number }> = function* ({ nums, target }, v) {
  const n = nums.length;
  const arr = v.array('nums', nums);
  const vars = v.vars();
  let total = 0;
  for (const num of nums) total += num;
  vars.set('total', total).set('target', target);
  yield v.frame(
    5,
    `total = ${total}. Whatever the signs, the running sum always stays between −${total} and ${total}, so those are the only sums to track.`,
  );

  if (Math.abs(target) > total) {
    vars.mark('target', 'bad');
    yield v.frame(8, `Even with every sign the same, the result can't go past ±${total}, so target ${target} is out of reach: 0 ways.`);
    return 0;
  }

  const width = 2 * total + 1;
  const ways: number[][] = Array.from({ length: n + 1 }, () => new Array<number>(width).fill(0));
  const blank = ways.map((row) => row.map((): number | string => ''));
  const grid = v.grid('ways  (rows: numbers used so far, columns: running sum; blank = 0)', blank, {
    rowLabels: ['none', ...nums.map((num, i) => `${i}: ±${num}`)],
    colLabels: Array.from({ length: width }, (_, k) => String(k - total)),
  });
  ways[0][total] = 1;
  grid.set(0, total, 1).mark(0, total, 'active').pointer('target', n, target + total);
  yield v.frame(12, 'Before any number gets a sign, the running sum is 0, in exactly one way.');

  let budget = Math.max(1, Math.min(FRAME_BUDGET, Math.floor(CELL_BUDGET / ((n + 1) * width))));
  let skipped = false;
  let labelled = false;
  for (let i = 1; i <= n; i++) {
    const num = nums[i - 1];
    if (budget > 0) {
      budget--;
      arr.pointer('i', i - 1).mark(i - 1, 'active');
      if (i > 1) arr.keep(i - 2, 'done');
      yield v.frame(14, `Give ${num} a sign: every running sum from the row above splits into sum + ${num} and sum − ${num}.`);
    } else {
      skipped = true;
    }
    for (let sum = -total; sum <= total; sum++) {
      const count = ways[i - 1][sum + total];
      if (count === 0) continue;
      const up = sum + num + total;
      const down = sum - num + total;
      const joined = [up, down].filter((col, k) => ways[i][col] !== 0 && (k === 0 || col !== up)).map((col) => col - total);
      const merges = joined.length > 0 || up === down;
      ways[i][up] = (ways[i][up] + count) | 0;
      ways[i][down] = (ways[i][down] + count) | 0;
      grid.set(i, up, ways[i][up]).set(i, down, ways[i][down]);
      if (budget > 0) {
        budget--;
        grid.mark(i - 1, sum + total, 'compare').mark(i, up, 'active').mark(i, down, 'active');
        const insight: boolean = !labelled && merges && num > 0;
        labelled ||= insight;
        const who = count === 1 ? '1 sign pattern reaches' : `${count} sign patterns reach`;
        const them = count === 1 ? 'it' : 'them';
        const note =
          num === 0
            ? `${who} ${signed(sum)}. +0 and −0 are different choices that land on the same sum, so the count doubles to ${ways[i][up]}.`
            : merges
              ? `${who} ${signed(sum)}; ±${num} sends ${them} to ${signed(sum + num)} and ${signed(sum - num)}. ${joined.map(signed).join(' and ')} already had patterns that got there differently, so the counts add up.`
              : `${who} ${signed(sum)}. Writing +${num} sends ${them} to ${signed(sum + num)}, writing −${num} sends ${them} to ${signed(sum - num)}.`;
        yield v.frame(20, note, insight ? 'insight' : undefined);
      } else {
        skipped = true;
      }
    }
  }

  const answer = ways[n][target + total];
  arr.pointer('i', null);
  grid.keep(n, target + total, answer === 0 ? 'bad' : 'found');
  yield v.frame(
    24,
    (skipped ? 'The animation skipped the later cells. ' : '') +
      (answer === 0
        ? `No sign assignment ends on ${target}: the last row has no count in that column, so the answer is 0.`
        : `After every number has a sign, ${answer === 1 ? '1 sign pattern ends' : `${answer} sign patterns end`} exactly on the target ${target}.`),
  );
  return answer;
};

export default trace;
