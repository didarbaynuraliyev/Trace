import type { Frame, TraceFn, Viz } from '@viz';

interface Result {
  value: number;
  counts: Map<number, number>;
}

interface Context {
  nums: number[];
  v: Viz;
  houses: ReturnType<Viz['array']>;
  asked: ReturnType<Viz['map']>;
  vars: ReturnType<Viz['vars']>;
  calls: ReturnType<Viz['stack']>;
  solved: Map<number, Result>;
  total: { calls: number };
}

const name = (i: number) => `best(${i})`;

function count(ctx: Context, i: number, times: number) {
  const key = name(i);
  const now = ((ctx.asked.get(key) as number | undefined) ?? 0) + times;
  ctx.asked.set(key, now);
  if (now > 1) ctx.asked.keep(key, 'bad');
  ctx.total.calls += times;
  ctx.vars.set('calls', ctx.total.calls);
}

function* best(ctx: Context, i: number): Generator<Frame, Result, void> {
  const { nums, v, houses, asked, vars, calls } = ctx;
  const n = nums.length;
  const known = ctx.solved.get(i);
  if (known && i < n) {
    for (const [index, times] of known.counts) count(ctx, index, times);
    const size = [...known.counts.values()].reduce((a, b) => a + b, 0);
    asked.mark(name(i), 'bad');
    vars.mark('calls', 'bad');
    yield v.frame(
      10,
      `${name(i)} again. It was fully solved before (${known.value}), but plain recursion keeps no notes, so its whole subtree of ${size} calls runs again.`,
    );
    return known;
  }

  calls.push(name(i));
  count(ctx, i, 1);
  if (i >= n) {
    asked.mark(name(i), 'active');
    yield v.frame(8, `${name(i)}: no houses are left from ${i} on, so the haul is 0.`);
    calls.pop();
    const result = { value: 0, counts: new Map([[i, 1]]) };
    ctx.solved.set(i, result);
    return result;
  }

  houses.pointer('i', i).mark(i, 'active');
  asked.mark(name(i), 'active');
  yield v.frame(
    10,
    `${name(i)}: the most money from ${i === n - 1 ? `house ${i} alone` : `houses ${i}..${n - 1}`}. First option: skip house ${i} and ask ${name(i + 1)}.`,
  );
  const skip = yield* best(ctx, i + 1);

  houses.pointer('i', i).mark(i, 'active');
  vars.set('skip', skip.value).mark('skip', 'compare');
  yield v.frame(
    10,
    `Back in ${name(i)}: skipping gives ${skip.value}. Second option: rob house ${i} (${nums[i]}), which rules out house ${i + 1}, so ask ${name(i + 2)}.`,
  );
  const rob = yield* best(ctx, i + 2);

  const value = Math.max(skip.value, nums[i] + rob.value);
  houses.pointer('i', i).mark(i, nums[i] + rob.value >= skip.value ? 'found' : 'muted');
  vars.set('rob', nums[i] + rob.value).set('skip', skip.value).mark('rob', 'compare').mark('skip', 'compare');
  asked.mark(name(i), 'found');
  yield v.frame(
    10,
    `${name(i)} = max(skip ${skip.value}, rob ${nums[i]} + ${rob.value} = ${nums[i] + rob.value}) = ${value}. Return it to the caller.`,
  );
  calls.pop();

  const counts = new Map<number, number>([[i, 1]]);
  for (const part of [skip.counts, rob.counts]) {
    for (const [index, times] of part) counts.set(index, (counts.get(index) ?? 0) + times);
  }
  const result = { value, counts };
  ctx.solved.set(i, result);
  return result;
}

const trace: TraceFn<{ nums: number[] }> = function* ({ nums }, v) {
  const houses = v.array('nums  (money in house i)', nums);
  const vars = v.vars();
  const calls = v.stack('call stack');
  const asked = v.map('times each call ran');
  const ctx: Context = { nums, v, houses, asked, vars, calls, solved: new Map(), total: { calls: 0 } };
  vars.set('calls', 0);
  yield v.frame(
    3,
    'best(i) is the most money from houses i to the end. At house i, either skip it, best(i + 1), or rob it and jump over its neighbour, nums[i] + best(i + 2).',
  );

  const answer = yield* best(ctx, 0);
  houses.pointer('i', null);
  vars.mark('calls', 'active');
  yield v.frame(
    3,
    `The answer is ${answer.value}, after ${ctx.total.calls} calls for only ${nums.length + 2} different questions, best(0) to best(${nums.length + 1}). The calls grow like the Fibonacci numbers: about 2·10²¹ for 100 houses.`,
  );
  return answer.value;
};

export default trace;
