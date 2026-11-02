import type { TraceFn } from '@viz';

const lookupsText = (n: number) => (n === 1 ? '1 lookup' : `${n} lookups`);

const trace: TraceFn<{ nums: number[] }> = function* ({ nums }, v) {
  const arr = v.array('nums', nums);
  const vars = v.vars();
  const values = v.set('values');
  let lookups = 0;
  vars.set('lookups', lookups);
  yield v.frame(3, 'First drop every value into a set: duplicates collapse, and "is x present?" becomes one O(1) lookup.');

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
  yield v.frame(7, 'Now count upward from every distinct value. There is no check for where a run starts, so every value starts a walk.');

  let best: number[] = [];
  let warned = false;
  const reachedFrom = new Map<number, number>();
  for (const num of [...values.values] as number[]) {
    let length = 1;
    vars.set('num', num).set('length', length).mark('length', 'active');
    values.mark(num, 'active');
    const inside = values.has(num - 1);
    yield v.frame(
      9,
      inside && !warned
        ? `Count upward from ${num}. ${num} sits inside a run that starts further left, but nothing tells this version that, so it walks anyway.`
        : `Count upward from ${num}.`,
    );
    warned ||= inside;

    for (;;) {
      lookups++;
      vars.set('lookups', lookups).mark('lookups', 'active');
      for (let k = 0; k < length; k++) values.mark(num + k, k === 0 ? 'active' : 'compare');
      if (!values.has(num + length)) break;
      length++;
      vars.set('length', length).mark('length', 'active');
      values.mark(num + length - 1, 'active');
      yield v.frame(11, `${num + length - 1} is present, so the walk from ${num} reaches length ${length}`);
    }
    const earlier = reachedFrom.get(num);
    yield v.frame(
      10,
      earlier === undefined
        ? `${num + length} is missing, so the walk from ${num} stops at length ${length}, after ${lookupsText(length)}.`
        : `${num + length} is missing, so the walk from ${num} stops at length ${length}. The walk from ${earlier} already covered every step of it, so ${length === 1 ? 'this lookup was' : `these ${length} lookups were`} wasted.`,
    );
    for (let k = 1; k < length; k++) if (!reachedFrom.has(num + k)) reachedFrom.set(num + k, num);

    if (length > longest) {
      for (const x of best) values.keep(x, null);
      best = Array.from({ length }, (_, k) => num + k);
      for (const x of best) values.keep(x, 'found');
      longest = length;
      vars.set('longest', longest).mark('longest', 'found');
      yield v.frame(13, `Length ${length} beats the best so far, so longest = ${longest}`);
    } else {
      vars.mark('longest', 'compare');
      yield v.frame(13, `Length ${length} doesn't beat ${longest}, so longest stays ${longest}`);
    }
  }

  vars.mark('lookups', 'found');
  yield v.frame(
    15,
    nums.length === 0
      ? 'The array is empty, so there is no run at all: return 0'
      : `The longest run has length ${longest}, after ${lookups} lookups. On one run of n values the walks cost n + (n − 1) + … + 1 ≈ n²/2 lookups.`,
  );
  return longest;
};

export default trace;
