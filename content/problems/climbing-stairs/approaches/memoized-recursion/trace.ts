import type { ArrayHandle, Frame, SeqHandle, TraceFn, VarsHandle, Viz } from '@viz';

interface Ctx {
  v: Viz;
  stairs: ArrayHandle;
  memo: ArrayHandle;
  vars: VarsHandle;
  calls: SeqHandle;
  values: number[];
  total: { calls: number; hits: number };
}

const name = (i: number) => `ways(${i})`;

function* ways(ctx: Ctx, i: number): Generator<Frame, number, void> {
  const { v, stairs, memo, vars, calls, values } = ctx;
  ctx.total.calls++;
  vars.set('calls', ctx.total.calls);
  calls.push(name(i));
  if (i <= 1) {
    stairs.pointer('i', i).mark(i, 'active');
    yield v.frame(
      9,
      i === 0
        ? 'ways(0): the ground, reached by making no moves. The base case answers 1 before memo is even looked at.'
        : 'ways(1): a single 1-step from the ground. The base case answers 1 before memo is even looked at.',
    );
    calls.pop();
    return 1;
  }
  if (values[i] !== 0) {
    ctx.total.hits++;
    stairs.pointer('i', i).mark(i, 'active');
    memo.mark(i, 'found');
    vars.set('memo hits', ctx.total.hits).mark('memo hits', 'found');
    yield v.frame(
      12,
      `${name(i)} was already worked out: memo[${i}] = ${values[i]}. Return it at once instead of recounting both ways in.`,
    );
    calls.pop();
    return values[i];
  }

  stairs.pointer('i', i).mark(i, 'active').mark(i - 1, 'compare');
  memo.pointer('i', i).mark(i, 'active');
  yield v.frame(
    14,
    `memo[${i}] is still 0, so work it out. The last move onto step ${i} is a 1-step from ${i - 1} or a 2-step from ${i - 2}: first ask ${name(i - 1)}.`,
  );
  const one = yield* ways(ctx, i - 1);

  stairs.pointer('i', i).mark(i, 'active').mark(i - 2, 'compare');
  memo.pointer('i', i).mark(i, 'active');
  vars.set('via 1-step', one).mark('via 1-step', 'compare');
  yield v.frame(14, `Back in ${name(i)}: ${one} ${one === 1 ? 'sequence ends' : 'sequences end'} with a 1-step. Now ask ${name(i - 2)} for the ones that end with a 2-step.`);
  const two = yield* ways(ctx, i - 2);

  values[i] = one + two;
  stairs.pointer('i', i).mark(i, 'found');
  memo.pointer('i', i).set(i, values[i]).keep(i, 'done').mark(i, 'active');
  vars.set('via 1-step', one).set('via 2-step', two).mark('via 1-step', 'compare').mark('via 2-step', 'compare');
  yield v.frame(
    15,
    `memo[${i}] = ${one} + ${two} = ${values[i]}. Written down, so every later ${name(i)} is a single lookup.`,
  );
  calls.pop();
  memo.pointer('i', null);
  return values[i];
}

function plainCalls(n: number): number {
  let below = 1;
  let here = 1;
  for (let i = 2; i <= n; i++) {
    const next = 1 + here + below;
    below = here;
    here = next;
  }
  return here;
}

const trace: TraceFn<{ n: number }> = function* ({ n }, v) {
  const stairs = v.array(
    'staircase  (step i is i high, step 0 is the ground)',
    Array.from({ length: n + 1 }, (_, i) => i),
    { style: 'bars' },
  );
  const values = new Array<number>(n + 1).fill(0);
  const memo = v.array('memo  (ways(i) once known, 0 = not yet)', values);
  const vars = v.vars();
  const calls = v.stack('call stack');
  const ctx: Ctx = { v, stairs, memo, vars, calls, values, total: { calls: 0, hits: 0 } };
  vars.set('calls', 0).set('memo hits', 0);
  stairs.pointer('top', n);
  memo.keep(0, 'muted');
  if (n >= 1) memo.keep(1, 'muted');
  yield v.frame(
    3,
    'memo gets a slot for every step, all 0. Every step can be reached at least one way, so 0 safely means "not worked out yet". Steps 0 and 1 are base cases and never use their slots.',
  );

  const answer = yield* ways(ctx, n);
  stairs.pointer('i', null).keep(n, 'found');
  if (n > 1) memo.keep(n, 'found');
  vars.mark('calls', 'active');
  yield v.frame(
    4,
    n <= 1
      ? `The answer is 1. ${name(n)} is a base case, so this took a single call.`
      : `The answer is ${answer}. Each step was worked out once, so it took ${ctx.total.calls} calls, 2n − 1 for n = ${n}. Plain recursion needs ${plainCalls(n).toLocaleString('en-US')} calls here${n < 45 ? ', and about 3.7·10⁹ for n = 45' : ''}.`,
  );
  return answer;
};

export default trace;
