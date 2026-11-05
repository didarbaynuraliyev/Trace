import type { ArrayHandle, Frame, SeqHandle, TraceFn, VarsHandle, Viz } from '@viz';

const FRAME_BUDGET = 1500;
const SUPERSCRIPT = '⁰¹²³⁴⁵⁶⁷⁸⁹';

interface Result {
  value: number;
  size: number;
  counts: Map<number, number>;
}

interface Ctx {
  v: Viz;
  s: string;
  digits: ArrayHandle;
  times: ArrayHandle;
  vars: VarsHandle;
  calls: SeqHandle;
  solved: Map<number, Result>;
  tally: Map<number, number>;
  total: { calls: number };
  live: () => boolean;
}

const name = (i: number) => `count(${i})`;

function big(x: number): string {
  if (x < 1e9) return Math.round(x).toLocaleString('en-US');
  const exponent = Math.floor(Math.log10(x));
  const mantissa = (x / 10 ** exponent).toFixed(1);
  return `about ${mantissa}·10${String(exponent).split('').map((d) => SUPERSCRIPT[Number(d)]).join('')}`;
}

function starting(k: number): string {
  return k === 1 ? '1 decoding starts' : `${big(k)} decodings start`;
}

function rest(ctx: Ctx, i: number): string {
  return i === ctx.s.length ? 'nothing' : `"${ctx.s.slice(i)}"`;
}

function add(ctx: Ctx, counts: Map<number, number>) {
  for (const [i, k] of counts) {
    const now = (ctx.tally.get(i) ?? 0) + k;
    ctx.tally.set(i, now);
    ctx.total.calls += k;
    ctx.times.set(i, now < 1e9 ? now : big(now));
    if (now > 1) ctx.times.keep(i, 'bad');
  }
  ctx.vars.set('calls', big(ctx.total.calls));
}

function* count(ctx: Ctx, i: number, line: number): Generator<Frame, Result, void> {
  const { v, s, digits, times, vars, calls, live } = ctx;
  const n = s.length;
  const known = ctx.solved.get(i);
  if (known) {
    add(ctx, known.counts);
    if (live()) {
      times.mark(i, 'bad');
      vars.mark('calls', 'bad');
      yield v.frame(
        line,
        known.size === 1
          ? `${name(i)} again. It returns ${known.value} at once, but it is still one more call.`
          : `${name(i)} again. It was fully counted before (${big(known.value)}), but plain recursion keeps no notes, so its whole subtree of ${big(known.size)} calls runs again.`,
      );
    }
    return known;
  }

  calls.push(name(i));
  add(ctx, new Map([[i, 1]]));
  if (i === n) {
    if (live()) {
      digits.range(null);
      times.mark(i, 'active');
      yield v.frame(8, `${name(i)}: the cuts used up every digit, so this is one complete decoding. Return 1.`);
    }
    calls.pop();
    const done = { value: 1, size: 1, counts: new Map([[i, 1]]) };
    ctx.solved.set(i, done);
    return done;
  }
  if (s[i] === '0') {
    if (live()) {
      digits.range(i, n - 1).mark(i, 'bad');
      times.mark(i, 'active');
      yield v.frame(11, `${name(i)}: the rest, ${rest(ctx, i)}, starts with 0, and no letter code starts with 0. Return 0.`);
    }
    calls.pop();
    const dead = { value: 0, size: 1, counts: new Map([[i, 1]]) };
    ctx.solved.set(i, dead);
    return dead;
  }

  if (live()) {
    digits.range(i, n - 1).mark(i, 'active');
    times.mark(i, 'active');
    yield v.frame(
      13,
      `${name(i)} counts the decodings of ${rest(ctx, i)}. First cut off "${s[i]}" as a one-digit letter and ask ${name(i + 1)} about the rest.`,
    );
  }
  const single = yield* count(ctx, i + 1, 13);

  const pairOk = i + 1 < n && Number(s.slice(i, i + 2)) <= 26;
  let double: Result | null = null;
  if (live()) {
    digits.range(i, n - 1);
    vars.set('ways', big(single.value)).mark('ways', 'compare');
    if (pairOk) {
      digits.mark([i, i + 1], 'found');
      yield v.frame(
        15,
        `Back in ${name(i)}: ${starting(single.value)} with "${s[i]}". "${s.slice(i, i + 2)}" is a letter too, so also ask ${name(i + 2)}.`,
      );
    } else {
      if (i + 1 < n) digits.mark([i, i + 1], 'bad');
      yield v.frame(
        14,
        `Back in ${name(i)}: ${starting(single.value)} with "${s[i]}". ${i + 1 < n ? `"${s.slice(i, i + 2)}" is above 26, so no letter uses two digits here.` : 'Only one digit is left, so there is no two-digit letter.'}`,
      );
    }
  }
  if (pairOk) double = yield* count(ctx, i + 2, 15);

  const value = single.value + (double?.value ?? 0);
  if (live()) {
    digits.range(i, n - 1).mark(i, 'found');
    times.mark(i, 'found');
    vars.set('ways', big(value)).mark('ways', 'found');
    yield v.frame(
      17,
      double
        ? `${name(i)} = ${big(single.value)} + ${big(double.value)} = ${big(value)}. Return it to the caller.`
        : `${name(i)} = ${big(value)}. Return it to the caller.`,
    );
  }
  calls.pop();

  const counts = new Map<number, number>([[i, 1]]);
  for (const part of double ? [single.counts, double.counts] : [single.counts]) {
    for (const [j, k] of part) counts.set(j, (counts.get(j) ?? 0) + k);
  }
  const result = { value, size: 1 + single.size + (double?.size ?? 0), counts };
  ctx.solved.set(i, result);
  return result;
}

const trace: TraceFn<{ s: string }> = function* ({ s }, v) {
  const n = s.length;
  const digits = v.array('s', s.split(''), { style: 'chars' });
  const times = v.array('times count(i) ran  (i = where the rest starts)', new Array<null>(n + 1).fill(null));
  const vars = v.vars();
  const calls = v.stack('call stack');
  let budget = FRAME_BUDGET;
  const live = () => budget-- > 0;
  const ctx: Ctx = { v, s, digits, times, vars, calls, solved: new Map(), tally: new Map(), total: { calls: 0 }, live };
  vars.set('calls', 0);
  yield v.frame(
    3,
    'count(i) is the number of ways to decode the digits from i to the end. The first letter is one digit, or two digits if they make 10 to 26, so count(i) = count(i + 1) + count(i + 2) when both cuts are allowed.',
  );

  const answer = yield* count(ctx, 0, 3);
  digits.range(null);
  vars.set('calls', big(ctx.total.calls)).mark('calls', 'active');
  yield v.frame(
    3,
    `${budget < 0 ? 'The animation skipped the later calls, but the counters kept counting. ' : ''}The answer is ${big(answer.value)}, after ${big(ctx.total.calls)} calls for only ${ctx.solved.size} different questions. The calls grow like the Fibonacci numbers: a 100-digit string that starts with 44 ones and twos takes about 1.1·10¹¹ of them.`,
  );
  return answer.value;
};

export default trace;
