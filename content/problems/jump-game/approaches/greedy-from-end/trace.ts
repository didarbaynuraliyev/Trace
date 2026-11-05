import type { TraceFn } from '@viz';

const FRAME_BUDGET = 1500;
const CELL_BUDGET = 40_000_000;
const frameBudget = (cells: number) => Math.max(200, Math.min(FRAME_BUDGET, Math.floor(CELL_BUDGET / Math.max(1, cells))));

const trace: TraceFn<{ nums: number[] }> = function* ({ nums }, v) {
  const n = nums.length;
  const arr = v.array('nums  (longest jump from i)', nums);
  const vars = v.vars();
  let budget = frameBudget(n);
  const live = () => budget-- > 0;
  let goal = n - 1;
  let checks = 0;

  arr.keep(goal, 'found').pointer('goal', goal);
  vars.set('goal', goal).mark('goal', 'active').set('checks', 0);
  yield v.frame(
    3,
    `Walk backwards. goal is the leftmost index known to reach the end. At the start that is the last index ${goal} itself: you are already there.`,
  );

  let explained = false;
  for (let i = n - 2; i >= 0; i--) {
    checks++;
    const far = i + nums[i];
    const reaches = far >= goal;
    const old = goal;
    if (reaches) goal = i;
    vars.set('i', i).set('checks', checks);
    if (!live()) {
      if (reaches) arr.keep(i, 'found');
      continue;
    }
    arr.pointer('i', i).mark(i, 'active');
    if (reaches) {
      arr.mark(old, 'compare');
      const why: string = !explained
        ? ` A jump may be shorter than nums[${i}], so landing exactly on ${old} is allowed, and from ${old} the end is reachable. Every index that reaches the end can now aim at ${i} instead.`
        : '';
      explained = true;
      yield v.frame(5, `${i} + nums[${i}] = ${i} + ${nums[i]} = ${far} ≥ goal = ${old}, so index ${i} can reach the end too.${why}`);
      arr.keep(i, 'found').pointer('goal', goal);
      vars.set('goal', goal).mark('goal', 'found');
      yield v.frame(6, `goal = ${i}. Only the leftmost good index matters: an index to its left that can jump past ${i} can also stop exactly on ${i}.`);
    } else {
      arr.mark(old, 'compare').keep(i, 'muted');
      yield v.frame(
        5,
        nums[i] === 0
          ? `nums[${i}] = 0: index ${i} can't move, so it can't reach goal = ${old}. It stays a dead end.`
          : `${i} + nums[${i}] = ${far} < goal = ${old}: the longest jump from ${i} falls short of every index that reaches the end, so ${i} doesn't.`,
      );
    }
  }

  arr.pointer('i', null);
  vars.mark('goal', goal === 0 ? 'found' : 'bad').mark('checks', 'active');
  if (goal === 0) arr.mark(0, 'found');
  else arr.mark(0, 'bad');
  yield v.frame(
    9,
    `${budget < 0 ? 'The animation skipped some steps. ' : ''}${
      goal === 0
        ? `goal reached index 0, so the start can reach the end: return true.`
        : `goal stopped at ${goal}, so index 0 can't reach the end: return false.`
    } That took ${checks} check${checks === 1 ? '' : 's'}, one per index: this scan always walks the whole array, while the forward scan returns false at the first gap it meets.`,
  );
  return goal === 0;
};

export default trace;
