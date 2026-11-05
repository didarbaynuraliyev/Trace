import type { TraceFn } from '@viz';

const FRAME_BUDGET = 1500;

const trace: TraceFn<{ nums: number[]; target: number }> = function* ({ nums, target }, v) {
  const arr = v.array('nums', nums);
  const vars = v.vars();
  let total = 0;
  for (const num of nums) total += num;
  vars.set('total', total).set('target', target);
  yield v.frame(
    5,
    `total = ${total}. Call the sum of the numbers that get a + sign P and of the ones that get a − sign N. Every number is in one group, so P + N = ${total}, and the result is P − N = ${target}.`,
  );

  if (Math.abs(target) > total) {
    vars.mark('target', 'bad');
    yield v.frame(8, `Even with every sign the same, the result can't go past ±${total}, so target ${target} is out of reach: 0 ways.`);
    return 0;
  }
  if ((total + target) % 2 !== 0) {
    vars.mark('total', 'bad').mark('target', 'bad');
    yield v.frame(
      8,
      `Adding the two equations gives 2·P = total + target = ${total + target}, which is odd, so no group of whole numbers can have that sum: 0 ways.`,
    );
    return 0;
  }

  const goal = (total + target) / 2;
  vars.set('goal', goal).mark('goal', 'active');
  yield v.frame(
    10,
    `2·P = ${total} + ${target}, so P = goal = ${goal}. Each subset of nums that adds up to ${goal} is exactly one sign pattern: its numbers get +, the rest get −. Count those subsets.`,
  );

  const ways = new Array<number>(goal + 1).fill(0);
  const row = v.array('ways[s]  (subsets of the numbers so far with sum s)', ways);
  ways[0] = 1;
  row.set(0, 1).mark(0, 'active');
  yield v.frame(12, `Before any number is considered, only the empty subset exists, with sum 0: ways[0] = 1. Sums above ${goal} can never help, so the row stops at ${goal}.`);

  let budget = FRAME_BUDGET;
  const live = () => budget-- > 0;
  let labelled = false;
  let explained = false;
  for (let i = 0; i < nums.length; i++) {
    const num = nums[i];
    if (live()) {
      arr.pointer('i', i).mark(i, 'active');
      if (i > 0) arr.keep(i - 1, 'done');
      vars.set('num', num).set('sum', '');
      yield v.frame(
        13,
        num > goal
          ? `${num} is larger than ${goal}, so no subset with sum up to ${goal} can contain it: it always gets a − sign, and the row stays as it is.`
          : num === 0
            ? `${num} can join any subset without changing its sum, so every count doubles: +0 and −0 are two different assignments.`
            : `Let ${num} join. Sweep the sums downward${goal > num ? ` from ${goal} to ${num}` : ''}, so ways[sum − ${num}] still counts subsets without this ${num} when it is read.`,
      );
    }
    for (let sum = goal; sum >= num; sum--) {
      const before = ways[sum];
      const add = ways[sum - num];
      ways[sum] = (before + add) | 0;
      row.set(sum, ways[sum]);
      if (!live()) continue;
      row.pointer('sum', sum).mark(sum, 'active').mark(sum - num, 'compare');
      vars.set('sum', sum);
      const insight: boolean = !labelled && before > 0 && add > 0 && num > 0;
      labelled ||= insight;
      let note: string;
      if (num === 0) {
        note = `ways[${sum}] = ${before}: leave the 0 out, or put it in, which keeps the sum at ${sum}. ${before} + ${add} = ${ways[sum]}.`;
      } else if (add === 0) {
        note = `No subset of the earlier numbers has sum ${sum - num}, so adding ${num} can't reach ${sum}: ways[${sum}] stays ${before}.`;
      } else if (explained && !insight) {
        note = `ways[${sum}] = ${before} (without ${num}) + ways[${sum - num}] = ${add} (with ${num}) = ${ways[sum]}.`;
      } else {
        note = `Without this ${num}, ways[${sum}] = ${before}: that many subsets already reach ${sum}. With it, every subset counted in ways[${sum - num}] = ${add} gains ${num} and reaches ${sum}. ${before} + ${add} = ${ways[sum]}.`;
        explained = true;
      }
      yield v.frame(15, note, insight ? 'insight' : undefined);
    }
    row.pointer('sum', null);
  }

  const answer = ways[goal];
  arr.pointer('i', null);
  if (nums.length > 0) arr.keep(nums.length - 1, 'done');
  row.pointer('sum', null).keep(goal, answer === 0 ? 'bad' : 'found');
  yield v.frame(
    18,
    `${budget < 0 ? 'The animation skipped the later updates. ' : ''}${answer === 0 ? `No subset adds up to ${goal}, so no sign pattern evaluates to ${target}: 0.` : `${answer} subset${answer === 1 ? ' adds' : 's add'} up to ${goal}, so ${answer} sign pattern${answer === 1 ? '' : 's'} evaluate${answer === 1 ? 's' : ''} to ${target}.`} The row kept ${goal + 1} counts; the running-sum table keeps ${(nums.length + 1) * (2 * total + 1)}.`,
  );
  return answer;
};

export default trace;
