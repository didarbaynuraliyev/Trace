import type { ArrayHandle, Frame, SeqHandle, TraceFn, VarsHandle, Viz } from '@viz';

const FRAME_BUDGET = 1500;
const SUPERSCRIPT = '⁰¹²³⁴⁵⁶⁷⁸⁹';

interface Ctx {
  v: Viz;
  s: string;
  digits: ArrayHandle;
  memo: ArrayHandle;
  vars: VarsHandle;
  calls: SeqHandle;
  values: number[];
  total: { calls: number; hits: number; depth: number };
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

function* count(ctx: Ctx, i: number): Generator<Frame, number, void> {
  const { v, s, digits, memo, vars, calls, values, live } = ctx;
  const n = s.length;
  ctx.total.calls++;
  vars.set('calls', ctx.total.calls);
  calls.push(name(i));
  ctx.total.depth = Math.max(ctx.total.depth, calls.length);
  if (i === n) {
    if (live()) {
      digits.range(null);
      yield v.frame(10, `${name(i)}: the cuts used up every digit, so this is one complete decoding. Return 1.`);
    }
    calls.pop();
    return 1;
  }
  if (s[i] === '0') {
    if (live()) {
      digits.range(i, n - 1).mark(i, 'bad');
      yield v.frame(13, `${name(i)}: the rest, ${rest(ctx, i)}, starts with 0, and no letter code starts with 0. Return 0.`);
    }
    calls.pop();
    return 0;
  }
  if (values[i] !== -1) {
    ctx.total.hits++;
    if (live()) {
      digits.range(i, n - 1).mark(i, 'active');
      memo.mark(i, 'found');
      vars.set('memo hits', ctx.total.hits).mark('memo hits', 'found');
      yield v.frame(
        16,
        `${name(i)} was already counted: memo[${i}] = ${big(values[i])}. Return it at once instead of exploring both cuts again.`,
      );
    }
    calls.pop();
    return values[i];
  }

  if (live()) {
    digits.range(i, n - 1).mark(i, 'active');
    memo.pointer('i', i).mark(i, 'active');
    yield v.frame(
      18,
      `memo[${i}] is still -1, so count the decodings of ${rest(ctx, i)}. First cut off "${s[i]}" as a one-digit letter and ask ${name(i + 1)}.`,
    );
  }
  let ways = yield* count(ctx, i + 1);

  const pairOk = i + 1 < n && Number(s.slice(i, i + 2)) <= 26;
  if (live()) {
    digits.range(i, n - 1);
    memo.pointer('i', i).mark(i, 'active');
    vars.set('ways', big(ways)).mark('ways', 'compare');
    if (pairOk) {
      digits.mark([i, i + 1], 'found');
      yield v.frame(
        20,
        `Back in ${name(i)}: ${starting(ways)} with "${s[i]}". "${s.slice(i, i + 2)}" is a letter too, so also ask ${name(i + 2)}.`,
      );
    } else {
      if (i + 1 < n) digits.mark([i, i + 1], 'bad');
      yield v.frame(
        19,
        `Back in ${name(i)}: ${starting(ways)} with "${s[i]}". ${i + 1 < n ? `"${s.slice(i, i + 2)}" is above 26, so no letter uses two digits here.` : 'Only one digit is left, so there is no two-digit letter.'}`,
      );
    }
  }
  if (pairOk) ways += yield* count(ctx, i + 2);

  values[i] = ways;
  memo.set(i, ways < 1e9 ? ways : big(ways)).keep(i, ways === 0 ? 'bad' : 'done');
  if (live()) {
    digits.range(i, n - 1).mark(i, 'found');
    memo.pointer('i', i).mark(i, 'active');
    vars.set('ways', big(ways)).mark('ways', 'found');
    yield v.frame(22, `memo[${i}] = ${big(ways)}. Written down, so every later ${name(i)} is a single lookup.`);
  }
  memo.pointer('i', null);
  calls.pop();
  return ways;
}

function plainCalls(s: string): number {
  const n = s.length;
  const size = new Array<number>(n + 2).fill(1);
  for (let i = n - 1; i >= 0; i--) {
    if (s[i] === '0') continue;
    size[i] = 1 + size[i + 1] + (i + 1 < n && Number(s.slice(i, i + 2)) <= 26 ? size[i + 2] : 0);
  }
  return size[0];
}

const trace: TraceFn<{ s: string }> = function* ({ s }, v) {
  const n = s.length;
  const digits = v.array('s', s.split(''), { style: 'chars' });
  const values = new Array<number>(n).fill(-1);
  const memo = v.array('memo[i]  (count(i) once known, -1 = not yet)', values);
  const vars = v.vars();
  const calls = v.stack('call stack');
  let budget = FRAME_BUDGET;
  const live = () => budget-- > 0;
  const ctx: Ctx = { v, s, digits, memo, vars, calls, values, total: { calls: 0, hits: 0, depth: 0 }, live };
  vars.set('calls', 0).set('memo hits', 0);
  yield v.frame(
    4,
    'count(i) = count(i + 1) + count(i + 2), the decodings of the digits from i on, but every answer is written into memo. It starts at -1 everywhere, because 0 is a real count.',
  );

  const answer = yield* count(ctx, 0);
  digits.range(null);
  vars.mark('calls', 'active');
  yield v.frame(
    5,
    `${budget < 0 ? 'The animation skipped the later calls, but the counters kept counting. ' : ''}The answer is ${big(answer)}, after ${ctx.total.calls} calls: each count(i) was worked out once. Plain recursion needs ${big(plainCalls(s))} calls here. The memo still holds ${n} counts and the calls went ${ctx.total.depth} deep; the loop needs two variables.`,
  );
  return answer;
};

export default trace;
