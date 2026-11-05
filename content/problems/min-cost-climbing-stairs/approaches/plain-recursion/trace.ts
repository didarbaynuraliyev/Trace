import type { ArrayHandle, Frame, MapHandle, SeqHandle, TraceFn, VarsHandle, Viz } from '@viz';

const FRAME_BUDGET = 1500;
const SUPERSCRIPT = '⁰¹²³⁴⁵⁶⁷⁸⁹';

interface Result {
  value: number;
  counts: Map<number, number>;
}

interface Ctx {
  v: Viz;
  n: number;
  cost: number[];
  steps: ArrayHandle;
  vars: VarsHandle;
  calls: SeqHandle;
  asked: MapHandle;
  solved: Map<number, Result>;
  times: Map<number, number>;
  total: { calls: number };
  live: () => boolean;
}

const name = (i: number) => `reach(${i})`;

function big(x: number): string {
  if (x < 1e9) return Math.round(x).toLocaleString('en-US');
  const exponent = Math.floor(Math.log10(x));
  const mantissa = (x / 10 ** exponent).toFixed(1);
  return `about ${mantissa}·10${String(exponent).split('').map((d) => SUPERSCRIPT[Number(d)]).join('')}`;
}

function tally(ctx: Ctx, i: number, times: number): number {
  const now = (ctx.times.get(i) ?? 0) + times;
  ctx.times.set(i, now);
  ctx.total.calls += times;
  return now;
}

function show(ctx: Ctx, steps: Iterable<number>) {
  for (const i of steps) {
    const now = ctx.times.get(i) ?? 0;
    ctx.asked.set(name(i), now < 1e9 ? now : big(now));
    if (now > 1) ctx.asked.keep(name(i), 'bad');
  }
  ctx.vars.set('calls', big(ctx.total.calls));
}

function where(ctx: Ctx, i: number): string {
  return i === ctx.n ? 'the top' : `step ${i}`;
}

function* reach(ctx: Ctx, i: number, caller: number | null): Generator<Frame, Result, void> {
  const { v, cost, steps, vars, calls, asked, live } = ctx;
  const known = ctx.solved.get(i);
  if (known && i > 1) {
    for (const [step, times] of known.counts) tally(ctx, step, times);
    const size = [...known.counts.values()].reduce((a, b) => a + b, 0);
    if (live()) {
      show(ctx, known.counts.keys());
      steps.pointer('i', caller).mark(i, 'bad');
      asked.mark(name(i), 'bad');
      vars.mark('calls', 'bad');
      yield v.frame(
        10,
        `${name(i)} again. It was fully priced before (${known.value}), but plain recursion keeps no notes, so its whole subtree of ${big(size)} calls runs again.`,
      );
    }
    return known;
  }

  calls.push(name(i));
  const times = tally(ctx, i, 1);
  if (i <= 1) {
    if (live()) {
      show(ctx, [i]);
      steps.pointer('i', i).mark(i, 'active');
      asked.mark(name(i), times > 1 ? 'bad' : 'active');
      yield v.frame(
        8,
        times > 1
          ? `${name(i)} again: a base case, so it is a single call, but it is asked once more. Step ${i} is still a free start: 0.`
          : `${name(i)}: step ${i} is a free starting point, so standing on it costs 0.`,
      );
    }
    calls.pop();
    const result = { value: 0, counts: new Map([[i, 1]]) };
    ctx.solved.set(i, result);
    return result;
  }

  if (live()) {
    show(ctx, [i]);
    steps.pointer('i', i).mark(i, 'active').mark(i - 1, 'compare');
    asked.mark(name(i), 'active');
    yield v.frame(
      10,
      `${name(i)}: the cheapest way to stand on ${where(ctx, i)}. You arrive by leaving step ${i - 1} (fee ${cost[i - 1]}) or step ${i - 2} (fee ${cost[i - 2]}). First ask ${name(i - 1)}.`,
    );
  }
  const one = yield* reach(ctx, i - 1, i);
  const viaOne = one.value + cost[i - 1];

  if (live()) {
    steps.pointer('i', i).mark(i, 'active').mark(i - 2, 'compare');
    vars.set('via 1-step', viaOne).mark('via 1-step', 'compare');
    yield v.frame(
      10,
      `Back in ${name(i)}: via step ${i - 1} costs ${name(i - 1)} + fee = ${one.value} + ${cost[i - 1]} = ${viaOne}. Now ask ${name(i - 2)}.`,
    );
  }
  const two = yield* reach(ctx, i - 2, i);
  const viaTwo = two.value + cost[i - 2];

  const value = Math.min(viaOne, viaTwo);
  if (live()) {
    steps.pointer('i', i).mark(i, 'found').mark(i - 1, viaOne <= viaTwo ? 'found' : 'compare').mark(i - 2, viaTwo <= viaOne ? 'found' : 'compare');
    vars.set('via 1-step', viaOne).set('via 2-step', viaTwo).mark('via 1-step', 'compare').mark('via 2-step', 'compare');
    asked.mark(name(i), 'found');
    yield v.frame(
      10,
      `${name(i)} = min(${one.value} + ${cost[i - 1]}, ${two.value} + ${cost[i - 2]}) = min(${viaOne}, ${viaTwo}) = ${value}. Return it to the caller.`,
    );
  }
  calls.pop();

  const counts = new Map<number, number>([[i, 1]]);
  for (const part of [one.counts, two.counts]) {
    for (const [step, k] of part) counts.set(step, (counts.get(step) ?? 0) + k);
  }
  const result = { value, counts };
  ctx.solved.set(i, result);
  return result;
}

const trace: TraceFn<{ cost: number[] }> = function* ({ cost }, v) {
  const n = cost.length;
  const steps = v.array('cost  (fee for leaving step i; the empty slot is the top)', [...cost, null]);
  const vars = v.vars();
  const calls = v.stack('call stack');
  const asked = v.map('times each call ran');
  let budget = FRAME_BUDGET;
  const live = () => budget-- > 0;
  const ctx: Ctx = { v, n, cost, steps, vars, calls, asked, solved: new Map(), times: new Map(), total: { calls: 0 }, live };
  vars.set('calls', 0);
  steps.pointer('top', n);
  yield v.frame(
    3,
    'reach(i) is the least you must pay to stand on step i, and the top is i = n. You arrive from step i − 1 or i − 2 and pay the fee of the step you leave, so reach(i) = min(reach(i − 1) + cost[i − 1], reach(i − 2) + cost[i − 2]), with reach(0) = reach(1) = 0.',
  );

  const answer = yield* reach(ctx, n, null);
  steps.pointer('i', null).keep(n, 'found');
  show(ctx, ctx.times.keys());
  vars.mark('calls', 'active');
  const skipped = budget < 0 ? 'The animation skipped the later calls, which repeat the same pattern. ' : '';
  yield v.frame(
    3,
    `${skipped}The top costs ${answer.value}, after ${big(ctx.total.calls)} calls for only ${n + 1} different questions, reach(0) to reach(${n}). The calls grow like the Fibonacci numbers: about 3.3·10⁸ for 40 steps, and about 1.4·10²⁰⁹ for 1000.`,
  );
  return answer.value;
};

export default trace;
