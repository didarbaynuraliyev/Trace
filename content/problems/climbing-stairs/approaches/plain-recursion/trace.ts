import type { ArrayHandle, Frame, MapHandle, SeqHandle, TraceFn, VarsHandle, Viz } from '@viz';

interface Result {
  value: number;
  counts: Map<number, number>;
}

interface Ctx {
  v: Viz;
  stairs: ArrayHandle;
  vars: VarsHandle;
  calls: SeqHandle;
  asked: MapHandle;
  solved: Map<number, Result>;
  total: { calls: number };
}

const name = (i: number) => `ways(${i})`;
const count = (k: number) => `${k} ${k === 1 ? 'way' : 'ways'}`;

function tally(ctx: Ctx, i: number, times: number): number {
  const key = name(i);
  const now = ((ctx.asked.get(key) as number | undefined) ?? 0) + times;
  ctx.asked.set(key, now);
  if (now > 1) ctx.asked.keep(key, 'bad');
  ctx.total.calls += times;
  ctx.vars.set('calls', ctx.total.calls);
  return now;
}

function* ways(ctx: Ctx, i: number, caller: number | null): Generator<Frame, Result, void> {
  const { v, stairs, vars, calls, asked } = ctx;
  const known = ctx.solved.get(i);
  if (known && i > 1) {
    for (const [step, times] of known.counts) tally(ctx, step, times);
    const size = [...known.counts.values()].reduce((a, b) => a + b, 0);
    stairs.pointer('i', caller).mark(i, 'bad');
    asked.mark(name(i), 'bad');
    vars.mark('calls', 'bad');
    yield v.frame(
      10,
      `${name(i)} again. It was fully worked out before (${known.value}), but plain recursion keeps no notes, so its whole subtree of ${size.toLocaleString('en-US')} calls runs again.`,
    );
    return known;
  }

  calls.push(name(i));
  const times = tally(ctx, i, 1);
  if (i <= 1) {
    stairs.pointer('i', i).mark(i, 'active');
    asked.mark(name(i), times > 1 ? 'bad' : 'active');
    const why = i === 0
      ? 'step 0 is the ground, and there is exactly one way to stand there: make no moves'
      : 'step 1 has only one way in, a single 1-step from the ground';
    yield v.frame(
      8,
      times > 1
        ? `${name(i)} again: a base case, so it is a single call, but it is asked for the ${times}${times === 2 ? 'nd' : times === 3 ? 'rd' : 'th'} time. Return 1.`
        : `${name(i)}: ${why}. Return 1.`,
    );
    calls.pop();
    const result = { value: 1, counts: new Map([[i, 1]]) };
    ctx.solved.set(i, result);
    return result;
  }

  stairs.pointer('i', i).mark(i, 'active').mark(i - 1, 'compare');
  asked.mark(name(i), 'active');
  yield v.frame(
    10,
    `${name(i)}: the last move onto step ${i} is a 1-step from step ${i - 1} or a 2-step from step ${i - 2}. First ask ${name(i - 1)}.`,
  );
  const one = yield* ways(ctx, i - 1, i);

  stairs.pointer('i', i).mark(i, 'active').mark(i - 2, 'compare');
  vars.set('via 1-step', one.value).mark('via 1-step', 'compare');
  yield v.frame(
    10,
    `Back in ${name(i)}: ${count(one.value)} ${one.value === 1 ? 'ends' : 'end'} with a 1-step from step ${i - 1}. Now ask ${name(i - 2)} for the sequences that end with a 2-step.`,
  );
  const two = yield* ways(ctx, i - 2, i);

  const value = one.value + two.value;
  stairs.pointer('i', i).mark(i, 'found').mark(i - 1, 'compare').mark(i - 2, 'compare');
  vars.set('via 1-step', one.value).set('via 2-step', two.value).mark('via 1-step', 'compare').mark('via 2-step', 'compare');
  asked.mark(name(i), 'found');
  yield v.frame(10, `${name(i)} = ${one.value} + ${two.value} = ${value}. Return it to the caller.`);
  calls.pop();

  const counts = new Map<number, number>([[i, 1]]);
  for (const part of [one.counts, two.counts]) {
    for (const [step, k] of part) counts.set(step, (counts.get(step) ?? 0) + k);
  }
  const result = { value, counts };
  ctx.solved.set(i, result);
  return result;
}

const trace: TraceFn<{ n: number }> = function* ({ n }, v) {
  const stairs = v.array(
    'staircase  (step i is i high, step 0 is the ground)',
    Array.from({ length: n + 1 }, (_, i) => i),
    { style: 'bars' },
  );
  const vars = v.vars();
  const calls = v.stack('call stack');
  const asked = v.map('times each call ran');
  const ctx: Ctx = { v, stairs, vars, calls, asked, solved: new Map(), total: { calls: 0 } };
  vars.set('calls', 0);
  stairs.pointer('top', n);
  yield v.frame(
    3,
    'ways(i) counts the move sequences that end on step i. The last move is a 1-step from i − 1 or a 2-step from i − 2, so ways(i) = ways(i − 1) + ways(i − 2), and ways(0) = ways(1) = 1.',
  );

  const answer = yield* ways(ctx, n, null);
  stairs.pointer('i', null).keep(n, 'found');
  vars.mark('calls', 'active');
  const tail = 'Each extra step multiplies the calls by about 1.6: ways(44) makes about 2.3·10⁹ of them, far past the time limit.';
  yield v.frame(
    3,
    n <= 1
      ? `The answer is 1. ${name(n)} is a base case, so this took a single call. ${tail}`
      : `The answer is ${answer.value}, after ${ctx.total.calls.toLocaleString('en-US')} calls for only ${n + 1} different questions, ways(0) to ways(${n}). ${tail}`,
  );
  return answer.value;
};

export default trace;
