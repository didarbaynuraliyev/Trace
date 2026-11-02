import type { Frame, TraceFn, Viz } from '@viz';

interface Context {
  nums: number[];
  v: Viz;
  houses: ReturnType<Viz['array']>;
  memo: ReturnType<Viz['array']>;
  vars: ReturnType<Viz['vars']>;
  calls: ReturnType<Viz['stack']>;
  values: number[];
  total: { calls: number; hits: number };
}

const name = (i: number) => `best(${i})`;

function* best(ctx: Context, i: number): Generator<Frame, number, void> {
  const { nums, v, houses, memo, vars, calls, values } = ctx;
  const n = nums.length;
  ctx.total.calls++;
  vars.set('calls', ctx.total.calls);
  calls.push(name(i));
  if (i >= n) {
    yield v.frame(10, `${name(i)}: no houses are left from ${i} on, so the haul is 0.`);
    calls.pop();
    return 0;
  }
  if (values[i] !== -1) {
    ctx.total.hits++;
    houses.mark(i, 'active');
    memo.mark(i, 'found');
    vars.set('memo hits', ctx.total.hits).mark('memo hits', 'found');
    yield v.frame(
      13,
      `${name(i)} was already solved: memo[${i}] = ${values[i]}. Return it at once instead of exploring both choices again.`,
    );
    calls.pop();
    return values[i];
  }

  houses.pointer('i', i).mark(i, 'active');
  memo.pointer('i', i).mark(i, 'active');
  yield v.frame(
    15,
    `memo[${i}] is still -1, so work it out. First option: skip house ${i} and ask ${name(i + 1)}.`,
  );
  const skip = yield* best(ctx, i + 1);

  houses.pointer('i', i).mark(i, 'active');
  memo.pointer('i', i).mark(i, 'active');
  vars.set('skip', skip).mark('skip', 'compare');
  yield v.frame(
    15,
    `Back in ${name(i)}: skipping gives ${skip}. Second option: rob house ${i} (${nums[i]}) and ask ${name(i + 2)}.`,
  );
  const rob = nums[i] + (yield* best(ctx, i + 2));

  values[i] = Math.max(skip, rob);
  houses.pointer('i', i).mark(i, rob >= skip ? 'found' : 'muted');
  memo.pointer('i', i).set(i, values[i]).keep(i, 'done').mark(i, 'active');
  vars.set('rob', rob).set('skip', skip).mark('rob', 'compare').mark('skip', 'compare');
  yield v.frame(
    16,
    `memo[${i}] = max(skip ${skip}, rob ${rob}) = ${values[i]}. Written down, so every later ${name(i)} is a single lookup.`,
  );
  calls.pop();
  memo.pointer('i', null);
  return values[i];
}

const trace: TraceFn<{ nums: number[] }> = function* ({ nums }, v) {
  const n = nums.length;
  const houses = v.array('nums  (money in house i)', nums);
  const values = new Array<number>(n).fill(-1);
  const memo = v.array('memo  (best(i) once known, -1 = not yet)', values);
  const vars = v.vars();
  const calls = v.stack('call stack');
  const ctx: Context = { nums, v, houses, memo, vars, calls, values, total: { calls: 0, hits: 0 } };
  vars.set('calls', 0).set('memo hits', 0);
  yield v.frame(
    4,
    'best(i) = max(best(i + 1), nums[i] + best(i + 2)), the most money from houses i to the end, but every answer is written into memo. It starts at -1 everywhere, because 0 is a real haul.',
  );

  const answer = yield* best(ctx, 0);
  houses.pointer('i', null);
  memo.keep(0, 'found');
  vars.mark('calls', 'active');
  yield v.frame(
    5,
    `The answer is ${answer}. Each house was solved once, so it took ${ctx.total.calls} calls, 2n + 1 for n = ${n}. Plain recursion needs ${plainCalls(n)} calls here.`,
  );
  return answer;
};

function plainCalls(n: number): number {
  let next = 1;
  let afterNext = 1;
  for (let i = n - 1; i >= 0; i--) {
    const here = 1 + next + afterNext;
    afterNext = next;
    next = here;
  }
  return next;
}

export default trace;
