import type { ArrayHandle, Frame, SeqHandle, TraceFn, VarsHandle, Viz } from '@viz';

const FRAME_BUDGET = 1500;
const SUPERSCRIPT = '⁰¹²³⁴⁵⁶⁷⁸⁹';

interface Ctx {
  v: Viz;
  n: number;
  cost: number[];
  steps: ArrayHandle;
  memo: ArrayHandle;
  vars: VarsHandle;
  calls: SeqHandle;
  values: number[];
  total: { calls: number; hits: number };
  live: () => boolean;
}

const name = (i: number) => `reach(${i})`;

function big(x: number): string {
  if (x < 1e9) return Math.round(x).toLocaleString('en-US');
  const exponent = Math.floor(Math.log10(x));
  const mantissa = (x / 10 ** exponent).toFixed(1);
  return `about ${mantissa}·10${String(exponent).split('').map((d) => SUPERSCRIPT[Number(d)]).join('')}`;
}

function* reach(ctx: Ctx, i: number): Generator<Frame, number, void> {
  const { v, n, cost, steps, memo, vars, calls, values, live } = ctx;
  ctx.total.calls++;
  vars.set('calls', ctx.total.calls);
  calls.push(name(i));
  if (i <= 1) {
    if (live()) {
      steps.pointer('i', i).mark(i, 'active');
      yield v.frame(10, `${name(i)}: step ${i} is a free starting point, so 0. The base case answers before memo is even looked at.`);
    }
    calls.pop();
    return 0;
  }
  if (values[i] !== -1) {
    ctx.total.hits++;
    vars.set('memo hits', ctx.total.hits);
    if (live()) {
      steps.pointer('i', i).mark(i, 'active');
      memo.mark(i, 'found');
      vars.mark('memo hits', 'found');
      yield v.frame(
        13,
        `${name(i)} was already priced: memo[${i}] = ${values[i]}. Return it at once instead of exploring both ways in again.`,
      );
    }
    calls.pop();
    return values[i];
  }

  if (live()) {
    steps.pointer('i', i).mark(i, 'active').mark(i - 1, 'compare');
    memo.pointer('i', i).mark(i, 'active');
    yield v.frame(
      15,
      `memo[${i}] is still -1, so work out the cheapest way onto ${i === n ? 'the top' : `step ${i}`}. First ask ${name(i - 1)}, for arriving from step ${i - 1}.`,
    );
  }
  const viaOne = (yield* reach(ctx, i - 1)) + cost[i - 1];

  if (live()) {
    steps.pointer('i', i).mark(i, 'active').mark(i - 2, 'compare');
    memo.pointer('i', i).mark(i, 'active');
    vars.set('via 1-step', viaOne).mark('via 1-step', 'compare');
    yield v.frame(
      15,
      `Back in ${name(i)}: via step ${i - 1} costs ${viaOne - cost[i - 1]} + fee ${cost[i - 1]} = ${viaOne}. Now ask ${name(i - 2)}, for arriving from step ${i - 2}.`,
    );
  }
  const viaTwo = (yield* reach(ctx, i - 2)) + cost[i - 2];

  values[i] = Math.min(viaOne, viaTwo);
  memo.set(i, values[i]).keep(i, 'done');
  if (live()) {
    steps.pointer('i', i).mark(i, 'found');
    memo.pointer('i', i).mark(i, 'active');
    vars.set('via 1-step', viaOne).set('via 2-step', viaTwo).mark('via 1-step', 'compare').mark('via 2-step', 'compare');
    yield v.frame(
      16,
      `memo[${i}] = min(via step ${i - 1}: ${viaOne}, via step ${i - 2}: ${viaTwo}) = ${values[i]}. Written down, so every later ${name(i)} is a single lookup.`,
    );
  }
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

const trace: TraceFn<{ cost: number[] }> = function* ({ cost }, v) {
  const n = cost.length;
  const steps = v.array('cost  (fee for leaving step i; the empty slot is the top)', [...cost, null]);
  const values = new Array<number>(n + 1).fill(-1);
  const memo = v.array('memo  (reach(i) once known, -1 = not yet)', values);
  const vars = v.vars();
  const calls = v.stack('call stack');
  let budget = FRAME_BUDGET;
  const live = () => budget-- > 0;
  const ctx: Ctx = { v, n, cost, steps, memo, vars, calls, values, total: { calls: 0, hits: 0 }, live };
  vars.set('calls', 0).set('memo hits', 0);
  steps.pointer('top', n);
  memo.keep(0, 'muted').keep(1, 'muted');
  yield v.frame(
    4,
    'reach(i) = min(reach(i − 1) + cost[i − 1], reach(i − 2) + cost[i − 2]), the cheapest way to stand on step i, but every answer is written into memo. It starts at -1, because 0 is a real price: steps 0 and 1 are free.',
  );

  const answer = yield* reach(ctx, n);
  steps.pointer('i', null).keep(n, 'found');
  memo.keep(n, 'found');
  vars.mark('calls', 'active');
  const skipped = budget < 0 ? 'The animation skipped the later calls, which repeat the same pattern. ' : '';
  yield v.frame(
    5,
    `${skipped}The top costs ${answer}. Each step was priced once, so it took ${ctx.total.calls} calls, 2n − 1 for n = ${n}. Plain recursion needs ${big(plainCalls(n))} calls here.`,
  );
  return answer;
};

export default trace;
