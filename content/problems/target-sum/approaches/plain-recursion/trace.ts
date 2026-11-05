import type { ArrayHandle, Frame, GridHandle, SeqHandle, TraceFn, VarsHandle, Viz } from '@viz';

const FRAME_BUDGET = 1500;
const DEPTH_LIMIT = 1000;
const GRID_LIMIT = 400;
const SUPERSCRIPT = '⁰¹²³⁴⁵⁶⁷⁸⁹';

const sup = (k: number) => String(k).split('').map((d) => SUPERSCRIPT[Number(d)]).join('');

function big(x: number): string {
  if (!Number.isFinite(x)) return 'more than 10³⁰⁸';
  if (x < 1e9) return Math.round(x).toLocaleString('en-US');
  const exponent = Math.floor(Math.log10(x));
  const mantissa = (x / 10 ** exponent).toFixed(1);
  return `about ${mantissa}·10${sup(exponent)}`;
}

const signed = (x: number) => (x > 0 ? `+${x}` : x < 0 ? `−${-x}` : '0');

interface Solved {
  value: number;
  calls: number;
  cells: Map<number, number> | null;
}

interface Ctx {
  v: Viz;
  nums: number[];
  target: number;
  total: number;
  width: number;
  arr: ArrayHandle;
  asked: GridHandle | null;
  counts: number[];
  vars: VarsHandle;
  stack: SeqHandle;
  solved: Map<number, Solved>;
  value: Int32Array;
  tally: { calls: number; skipped: boolean };
  budget: { left: number };
  told: { enter: boolean; back: boolean };
}

const name = (i: number, sum: number) => `count(${i}, ${sum})`;

function live(ctx: Ctx): boolean {
  return ctx.budget.left-- > 0;
}

function add(ctx: Ctx, key: number, times: number) {
  ctx.counts[key] += times;
  const now = ctx.counts[key];
  const i = Math.floor(key / ctx.width);
  const col = key % ctx.width;
  ctx.asked?.set(i, col, now < 1e9 ? now : big(now));
  if (now > 1) ctx.asked?.keep(i, col, 'bad');
}

function merge(into: Map<number, number> | null, from: Map<number, number> | null): Map<number, number> | null {
  if (!into || !from) return null;
  for (const [key, times] of from) into.set(key, (into.get(key) ?? 0) + times);
  return into;
}

function* count(ctx: Ctx, i: number, sum: number, line: number): Generator<Frame, Solved, void> {
  const { v, nums, target, arr, asked, vars, stack } = ctx;
  const n = nums.length;
  const col = sum + ctx.total;
  const key = i * ctx.width + col;
  const known = ctx.solved.get(key);
  if (known && i < n) {
    if (known.cells) for (const [cell, times] of known.cells) add(ctx, cell, times);
    ctx.tally.calls += known.calls;
    vars.set('calls', big(ctx.tally.calls));
    if (live(ctx)) {
      arr.pointer('i', i);
      asked?.pointer('call', i, col).mark(i, col, 'bad');
      vars.mark('calls', 'bad');
      yield v.frame(
        line,
        `${name(i, sum)} again: another sign pattern of the first ${i} number${i === 1 ? '' : 's'} also reached ${signed(sum)}. Its answer (${known.value}) was worked out before, but plain recursion keeps no notes, so all ${big(known.calls)} calls below it run again.`,
      );
    }
    return known;
  }
  if (i < n && (stack.length >= DEPTH_LIMIT || ctx.budget.left <= 0)) {
    const quiet = { value: ctx.value[key], calls: 2 ** (n - i + 1) - 1, cells: null };
    ctx.tally.calls += quiet.calls;
    ctx.tally.skipped = true;
    vars.set('calls', big(ctx.tally.calls));
    ctx.solved.set(key, quiet);
    return quiet;
  }

  ctx.tally.calls++;
  add(ctx, key, 1);
  vars.set('calls', big(ctx.tally.calls));
  stack.push(name(i, sum));
  if (i === n) {
    const hit = sum === target ? 1 : 0;
    if (live(ctx)) {
      arr.pointer('i', null);
      asked?.pointer('call', i, col).mark(i, col, hit ? 'found' : 'muted');
      yield v.frame(
        8,
        hit
          ? `${name(n, sum)}: every number has a sign and the result is ${signed(sum)}, the target. This sign pattern counts: return 1.`
          : `${name(n, sum)}: every number has a sign and the result is ${signed(sum)}, not ${signed(target)}. Return 0.`,
      );
    }
    stack.pop();
    return { value: hit, calls: 1, cells: asked ? new Map([[key, 1]]) : null };
  }

  const num = nums[i];
  if (live(ctx)) {
    arr.pointer('i', i).mark(i, 'active');
    asked?.pointer('call', i, col).mark(i, col, 'active');
    yield v.frame(
      10,
      ctx.told.enter
        ? `${name(i, sum)}: first +${num}, ask ${name(i + 1, sum + num)}.`
        : `${name(i, sum)} counts the ways to sign ${i === 0 ? 'all the numbers' : `numbers ${i}..${n - 1}, given that the first ${i} add up to ${signed(sum)},`} so that the result is ${signed(target)}. Try both signs for ${num}, starting with +${num}: ask ${name(i + 1, sum + num)}.`,
    );
    ctx.told.enter = true;
  }
  const plus = yield* count(ctx, i + 1, sum + num, 10);
  if (live(ctx)) {
    arr.pointer('i', i).mark(i, 'active');
    asked?.pointer('call', i, col).mark(i, col, 'active');
    vars.set('plus', plus.value).set('minus', '').mark('plus', 'compare');
    yield v.frame(
      11,
      ctx.told.back
        ? `Back in ${name(i, sum)}: plus = ${plus.value}. Now −${num}: ask ${name(i + 1, sum - num)}.`
        : `Back in ${name(i, sum)}: with +${num}, plus = ${plus.value} way${plus.value === 1 ? '' : 's'} to finish on the target. Now try −${num}: ask ${name(i + 1, sum - num)}.`,
    );
    ctx.told.back = true;
  }
  const minus = yield* count(ctx, i + 1, sum - num, 11);
  const value = (plus.value + minus.value) | 0;
  if (live(ctx)) {
    arr.pointer('i', i).mark(i, 'active');
    asked?.pointer('call', i, col).mark(i, col, 'found');
    vars.set('plus', plus.value).set('minus', minus.value).mark('plus', 'compare').mark('minus', 'compare');
    yield v.frame(12, `${name(i, sum)} = ${plus.value} + ${minus.value} = ${value}. Return it to the caller, and forget it.`);
  }
  stack.pop();
  const result = { value, calls: 1 + plus.calls + minus.calls, cells: merge(merge(asked ? new Map([[key, 1]]) : null, plus.cells), minus.cells) };
  ctx.solved.set(key, result);
  return result;
}

const trace: TraceFn<{ nums: number[]; target: number }> = function* ({ nums, target }, v) {
  const n = nums.length;
  let total = 0;
  for (const num of nums) total += num;
  const width = 2 * total + 1;
  const value = new Int32Array((n + 1) * width);
  for (let col = 0; col < width; col++) value[n * width + col] = col - total === target ? 1 : 0;
  for (let i = n - 1; i >= 0; i--) {
    for (let col = 0; col < width; col++) {
      const up = col + nums[i];
      const down = col - nums[i];
      const a = up < width ? value[(i + 1) * width + up] : 0;
      const b = down >= 0 ? value[(i + 1) * width + down] : 0;
      value[i * width + col] = (a + b) | 0;
    }
  }
  const times = new Float64Array((n + 1) * width);
  times[total] = 1;
  for (let i = 0; i < n; i++) {
    for (let col = 0; col < width; col++) {
      const t = times[i * width + col];
      if (t === 0) continue;
      times[(i + 1) * width + col + nums[i]] += t;
      times[(i + 1) * width + col - nums[i]] += t;
    }
  }

  const arr = v.array('nums', nums);
  const counts = new Array<number>((n + 1) * width).fill(0);
  const asked = (n + 1) * width <= GRID_LIMIT
    ? v.grid(
      'times count(i, sum) ran  (rows: numbers signed so far, columns: running sum)',
      Array.from({ length: n + 1 }, () => new Array<string>(width).fill('')),
      {
        rowLabels: Array.from({ length: n + 1 }, (_, i) => `i=${i}`),
        colLabels: Array.from({ length: width }, (_, col) => String(col - total)),
      },
    )
    : null;
  const vars = v.vars();
  const stack = v.stack('call stack');
  const ctx: Ctx = {
    v, nums, target, total, width, arr, asked, counts, vars, stack, solved: new Map(), value,
    tally: { calls: 0, skipped: false }, budget: { left: FRAME_BUDGET }, told: { enter: false, back: false },
  };
  vars.set('calls', 0);
  yield v.frame(
    3,
    `count(i, sum) gives nums[i] a + and then a −, and recurses on the rest. Start with no signs yet: ${name(0, 0)}. The ${n} number${n === 1 ? '' : 's'} have 2${sup(n)} = ${big(2 ** n)} sign patterns.`,
  );

  const answer = yield* count(ctx, 0, 0, 3);
  let different = 0;
  for (let key = 0; key < times.length; key++) {
    if (times[key] === 0) continue;
    different++;
    if (ctx.tally.skipped && asked) {
      const i = Math.floor(key / width);
      const col = key % width;
      asked.set(i, col, times[key] < 1e9 ? times[key] : big(times[key])).keep(i, col, times[key] > 1 ? 'bad' : null);
    }
  }
  arr.pointer('i', null);
  asked?.pointer('call', null);
  vars.set('calls', big(ctx.tally.calls)).mark('calls', 'active');
  yield v.frame(
    3,
    `${ctx.tally.skipped || ctx.budget.left < 0 ? 'The animation skipped the later calls, but the counters are exact. ' : ''}The answer is ${answer.value}, after ${big(ctx.tally.calls)} call${ctx.tally.calls === 1 ? '' : 's'}: every one of the 2${sup(n)} sign patterns ends in its own base case, yet there are only ${big(different)} different (i, sum) pairs${asked && ctx.tally.calls > different ? '; red cells ran more than once' : ''}. A stress test has 40 numbers: 2⁴¹ − 1, about 2.2·10¹² calls.`,
  );
  return answer.value;
};

export default trace;
