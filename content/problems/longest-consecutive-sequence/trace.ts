import type { TraceFn } from '@viz';

const trace: TraceFn<{ nums: number[] }> = function* ({ nums }, v) {
  const arr = v.array('nums', nums);
  const vars = v.vars();
  const values = v.set('values');
  yield v.frame(3, 'First drop every value into a set: duplicates collapse, and "is x present?" becomes an O(1) question.');

  for (let i = 0; i < nums.length; i++) {
    const num = nums[i];
    const dup = values.has(num);
    values.add(num).mark(num, dup ? 'compare' : 'active');
    arr.pointer('i', i).mark(i, 'active');
    yield v.frame(5, dup ? `${num} is already in the set, so the duplicate adds nothing` : `Add ${num}`);
    arr.keep(i, 'done');
  }
  arr.pointer('i', null);

  let longest = 0;
  vars.set('longest', longest);
  yield v.frame(7, 'Now visit each distinct value once. Only a value with no left neighbour may start counting.');

  let best: number[] = [];
  let shown = false;
  for (const num of [...values.values] as number[]) {
    vars.set('num', num);
    values.mark(num, 'active');
    if (values.has(num - 1)) {
      values.mark(num - 1, 'compare');
      yield v.frame(
        9,
        `${num - 1} is in the set, so ${num} sits inside a run that starts further left. Skip it: that run's start will count it.`,
        shown ? undefined : 'insight',
      );
      shown = true;
      continue;
    }

    let length = 1;
    vars.set('length', length).mark('length', 'active');
    values.keep(num, 'found');
    yield v.frame(12, `${num - 1} is missing, so ${num} starts a run. Count upward from here.`);

    while (values.has(num + length)) {
      values.keep(num + length, 'found');
      length++;
      vars.set('length', length).mark('length', 'active');
      yield v.frame(14, `${num + length - 1} is present too, so the run grows to length ${length}`);
    }
    values.mark(num, 'active');
    yield v.frame(
      13,
      length === 1
        ? `${num + 1} is missing, so ${num} is a run of length 1 on its own`
        : `${num + length} is missing, so the run ${num}…${num + length - 1} ends with length ${length}`,
    );

    const run = Array.from({ length }, (_, k) => num + k);
    if (length > longest) {
      for (const x of best) values.keep(x, 'done');
      best = run;
      longest = length;
      vars.set('longest', longest).mark('longest', 'found');
      yield v.frame(16, `A run of length ${length} beats the best so far, so longest = ${longest}`);
    } else {
      for (const x of run) values.keep(x, 'done');
      vars.mark('longest', 'compare');
      yield v.frame(16, `Length ${length} doesn't beat ${longest}, so longest stays ${longest}`);
    }
  }

  yield v.frame(
    18,
    nums.length === 0
      ? 'The array is empty, so there is no run at all: return 0'
      : `Every run was counted once, from its start. The longest has length ${longest}.`,
  );
  return longest;
};

export default trace;
