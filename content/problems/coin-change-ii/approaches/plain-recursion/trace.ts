import type { ArrayHandle, Frame, GridHandle, SeqHandle, TraceFn, VarsHandle, Viz } from '@viz';

const FRAME_BUDGET = 1500;
const DEPTH_LIMIT = 1000;
const GRID_LIMIT = 400;
const SUPERSCRIPT = '⁰¹²³⁴⁵⁶⁷⁸⁹';

function big(x: number): string {
  if (!Number.isFinite(x)) return 'more than 10³⁰⁸';
  if (x < 1e9) return Math.round(x).toLocaleString('en-US');
  const exponent = Math.floor(Math.log10(x));
  const mantissa = (x / 10 ** exponent).toFixed(1);
  return `about ${mantissa}·10${String(exponent).split('').map((d) => SUPERSCRIPT[Number(d)]).join('')}`;
}

interface Solved {
  value: number;
  calls: number;
  cells: Map<number, number> | null;
}

interface Ctx {
  v: Viz;
  coins: number[];
  width: number;
  coinRow: ArrayHandle;
  asked: GridHandle | null;
  counts: number[];
  vars: VarsHandle;
  stack: SeqHandle;
  solved: Map<number, Solved>;
  value: Int32Array;
  size: Float64Array;
  total: { calls: number; skipped: boolean };
  budget: { left: number };
  told: { enter: boolean; back: boolean };
}

const name = (i: number, left: number) => `count(${i}, ${left})`;

function live(ctx: Ctx): boolean {
  return ctx.budget.left-- > 0;
}

function add(ctx: Ctx, key: number, times: number) {
  ctx.counts[key] += times;
  const now = ctx.counts[key];
  const i = Math.floor(key / ctx.width);
  const left = key % ctx.width;
  ctx.asked?.set(i, left, now < 1e9 ? now : big(now));
  if (now > 1) ctx.asked?.keep(i, left, 'bad');
}

function merge(into: Map<number, number> | null, from: Map<number, number> | null): Map<number, number> | null {
  if (!into || !from) return null;
  for (const [key, times] of from) into.set(key, (into.get(key) ?? 0) + times);
  return into;
}

function* count(ctx: Ctx, i: number, left: number, line: number): Generator<Frame, Solved, void> {
  const { v, coins, coinRow, asked, vars, stack } = ctx;
  const n = coins.length;
  const key = i * ctx.width + left;
  const base = left === 0 || i === n;
  const known = ctx.solved.get(key);
  if (known && !base) {
    if (known.cells) for (const [cell, times] of known.cells) add(ctx, cell, times);
    ctx.total.calls += known.calls;
    vars.set('calls', big(ctx.total.calls));
    if (live(ctx)) {
      coinRow.pointer('i', i);
      asked?.pointer('call', i, left).mark(i, left, 'bad');
      vars.mark('calls', 'bad');
      yield v.frame(
        line,
        `${name(i, left)} again. It was fully worked out before (${known.value}), but plain recursion keeps no notes, so its whole subtree of ${big(known.calls)} calls runs again.`,
      );
    }
    return known;
  }
  if (!base && (stack.length >= DEPTH_LIMIT || ctx.budget.left <= 0)) {
    const quiet = { value: ctx.value[key], calls: ctx.size[key], cells: null };
    ctx.total.calls += quiet.calls;
    ctx.total.skipped = true;
    vars.set('calls', big(ctx.total.calls));
    ctx.solved.set(key, quiet);
    return quiet;
  }

  ctx.total.calls++;
  add(ctx, key, 1);
  vars.set('calls', big(ctx.total.calls));
  stack.push(name(i, left));
  if (left === 0) {
    if (live(ctx)) {
      asked?.pointer('call', i, left).mark(i, left, 'found');
      yield v.frame(8, `${name(i, 0)}: nothing is left to pay, so the coins chosen on the way here form one finished combination. Return 1.`);
    }
    stack.pop();
    return { value: 1, calls: 1, cells: asked ? new Map([[key, 1]]) : null };
  }
  if (i === n) {
    if (live(ctx)) {
      coinRow.pointer('i', null);
      asked?.pointer('call', i, left).mark(i, left, 'muted');
      yield v.frame(11, `${name(i, left)}: ${left} is still unpaid, but every coin value has been decided. Dead end: return 0.`);
    }
    stack.pop();
    return { value: 0, calls: 1, cells: asked ? new Map([[key, 1]]) : null };
  }

  const coin = coins[i];
  if (live(ctx)) {
    coinRow.pointer('i', i).mark(i, 'active');
    asked?.pointer('call', i, left).mark(i, left, 'active');
    yield v.frame(
      13,
      ctx.told.enter
        ? `${name(i, left)}: first no more ${coin}s, so ask ${name(i + 1, left)}.`
        : `${name(i, left)}: the combinations that pay ${left} with coins[${i}..]. Either no more ${coin}s are used, or one more ${coin} is paid. First ask ${name(i + 1, left)}: move on to the next coin.`,
    );
    ctx.told.enter = true;
  }
  const skip = yield* count(ctx, i + 1, left, 13);
  let value = skip.value;
  let calls = 1 + skip.calls;
  let cells = merge(asked ? new Map([[key, 1]]) : null, skip.cells);
  if (coin <= left) {
    if (live(ctx)) {
      coinRow.pointer('i', i).mark(i, 'active');
      asked?.pointer('call', i, left).mark(i, left, 'active');
      vars.set('ways', skip.value).mark('ways', 'compare');
      yield v.frame(
        15,
        ctx.told.back
          ? `Back in ${name(i, left)}: ${skip.value} without another ${coin}. Now one more ${coin}: ask ${name(i, left - coin)}.`
          : `Back in ${name(i, left)}: ${skip.value} without another ${coin}. Now pay one more ${coin} and stay on it, since it may be used again: ask ${name(i, left - coin)}.`,
      );
      ctx.told.back = true;
    }
    const use = yield* count(ctx, i, left - coin, 15);
    value = (value + use.value) | 0;
    calls += use.calls;
    cells = merge(cells, use.cells);
    if (live(ctx)) {
      coinRow.pointer('i', i).mark(i, 'active');
      asked?.pointer('call', i, left).mark(i, left, 'found');
      vars.set('ways', value).mark('ways', 'found');
      yield v.frame(17, `${name(i, left)} = ${skip.value} + ${use.value} = ${value}. Return it to the caller, and forget it.`);
    }
  } else if (live(ctx)) {
    coinRow.pointer('i', i).mark(i, 'muted');
    asked?.pointer('call', i, left).mark(i, left, 'found');
    vars.set('ways', value).mark('ways', 'found');
    yield v.frame(17, `Back in ${name(i, left)}: a ${coin} is more than the ${left} left, so only the first option counts. Return ${value}.`);
  }
  stack.pop();
  const result = { value, calls, cells };
  ctx.solved.set(key, result);
  return result;
}

function exactTimes(coins: number[], amount: number): Float64Array {
  const n = coins.length;
  const width = amount + 1;
  const times = new Float64Array((n + 1) * width);
  times[amount] = 1;
  for (let i = 0; i <= n; i++) {
    for (let left = amount; left >= 0; left--) {
      const t = times[i * width + left];
      if (t === 0 || left === 0 || i === n) continue;
      times[(i + 1) * width + left] += t;
      if (coins[i] <= left) times[i * width + left - coins[i]] += t;
    }
  }
  return times;
}

const trace: TraceFn<{ amount: number; coins: number[] }> = function* ({ amount, coins }, v) {
  const n = coins.length;
  const width = amount + 1;
  const value = new Int32Array((n + 1) * width);
  const size = new Float64Array((n + 1) * width);
  for (let i = n; i >= 0; i--) {
    for (let left = 0; left <= amount; left++) {
      const key = i * width + left;
      if (left === 0 || i === n) {
        value[key] = left === 0 ? 1 : 0;
        size[key] = 1;
        continue;
      }
      value[key] = value[key + width];
      size[key] = 1 + size[key + width];
      if (coins[i] <= left) {
        value[key] = (value[key] + value[key - coins[i]]) | 0;
        size[key] += size[key - coins[i]];
      }
    }
  }

  const coinRow = v.array('coins', coins);
  const counts = new Array<number>((n + 1) * width).fill(0);
  const asked = (n + 1) * width <= GRID_LIMIT
    ? v.grid(
      'times count(i, left) ran  (rows: first coin still allowed, columns: amount left)',
      Array.from({ length: n + 1 }, () => new Array<string>(width).fill('')),
      {
        rowLabels: Array.from({ length: n + 1 }, (_, i) => (i < n ? `i=${i} (${coins[i]})` : `i=${n} (none)`)),
        colLabels: Array.from({ length: width }, (_, left) => String(left)),
      },
    )
    : null;
  const vars = v.vars();
  const stack = v.stack('call stack');
  const ctx: Ctx = {
    v, coins, width, coinRow, asked, counts, vars, stack, solved: new Map(), value, size,
    total: { calls: 0, skipped: false }, budget: { left: FRAME_BUDGET }, told: { enter: false, back: false },
  };
  vars.set('calls', 0);
  yield v.frame(
    3,
    `count(i, left) counts the combinations that pay left using coins[i] and the coins after it. Deciding the coin values in order means every combination is built in exactly one way. Start with ${name(0, amount)}.`,
  );

  const answer = yield* count(ctx, 0, amount, 3);
  const times = exactTimes(coins, amount);
  let different = 0;
  for (let key = 0; key < times.length; key++) {
    if (times[key] === 0) continue;
    different++;
    if (ctx.total.skipped && asked) {
      const i = Math.floor(key / width);
      const left = key % width;
      asked.set(i, left, times[key] < 1e9 ? times[key] : big(times[key])).keep(i, left, times[key] > 1 ? 'bad' : null);
    }
  }
  coinRow.pointer('i', null);
  asked?.pointer('call', null);
  vars.set('calls', big(ctx.total.calls)).mark('calls', 'active');
  yield v.frame(
    3,
    `${ctx.total.skipped || ctx.budget.left < 0 ? 'The animation skipped the later calls, but the counters are exact. ' : ''}The answer is ${answer.value}, after ${big(ctx.total.calls)} call${ctx.total.calls === 1 ? '' : 's'} for only ${different} different (i, left) pair${different === 1 ? '' : 's'}${asked && ctx.total.calls > different ? '; red cells ran more than once' : ''}. The first stress test (300 even coins, the odd amount 4999) needs about 2·10²³ calls just to find 0.`,
  );
  return answer.value;
};

export default trace;
