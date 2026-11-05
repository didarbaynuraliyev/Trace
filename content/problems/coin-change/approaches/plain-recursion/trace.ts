import type { ArrayHandle, Frame, SeqHandle, TraceFn, VarsHandle, Viz } from '@viz';

const FRAME_BUDGET = 1500;
const DEPTH_LIMIT = 1000;
const SUPERSCRIPT = '⁰¹²³⁴⁵⁶⁷⁸⁹';

interface Result {
  value: number;
  size: number;
  counts: Map<number, number> | null;
}

interface Ctx {
  v: Viz;
  coins: number[];
  coinRow: ArrayHandle;
  times: ArrayHandle;
  vars: VarsHandle;
  calls: SeqHandle;
  solved: Map<number, Result>;
  tally: Map<number, number>;
  value: number[];
  size: number[];
  total: { calls: number };
  budget: { left: number };
}

const name = (a: number) => `fewest(${a})`;
const coinsText = (k: number) => (k === -1 ? 'impossible' : `${k} coin${k === 1 ? '' : 's'}`);

function big(x: number): string {
  if (!Number.isFinite(x)) return 'more than 10³⁰⁸';
  if (x < 1e9) return Math.round(x).toLocaleString('en-US');
  const exponent = Math.floor(Math.log10(x));
  const mantissa = (x / 10 ** exponent).toFixed(1);
  return `about ${mantissa}·10${String(exponent).split('').map((d) => SUPERSCRIPT[Number(d)]).join('')}`;
}

function live(ctx: Ctx): boolean {
  return ctx.budget.left-- > 0;
}

function add(ctx: Ctx, counts: Map<number, number>) {
  for (const [a, k] of counts) {
    const now = (ctx.tally.get(a) ?? 0) + k;
    ctx.tally.set(a, now);
    ctx.times.set(a, now < 1e9 ? now : big(now));
    if (now > 1) ctx.times.keep(a, 'bad');
  }
}

function* fewest(ctx: Ctx, left: number): Generator<Frame, Result, void> {
  const { v, coins, coinRow, times, vars, calls } = ctx;
  const known = ctx.solved.get(left);
  if (known) {
    ctx.total.calls += known.size;
    if (known.counts) add(ctx, known.counts);
    vars.set('calls', big(ctx.total.calls));
    if (live(ctx)) {
      times.mark(left, 'bad');
      vars.mark('calls', 'bad');
      yield v.frame(
        13,
        known.size === 1
          ? `${name(left)} again. It answers ${known.value} at once, but it is still one more call.`
          : `${name(left)} again. It was fully worked out before (${coinsText(known.value)}), but plain recursion keeps no notes, so its whole subtree of ${big(known.size)} calls runs again.`,
      );
    }
    return known;
  }
  if (calls.length >= DEPTH_LIMIT) ctx.budget.left = -1;
  if (ctx.budget.left <= 0) {
    const quiet = { value: ctx.value[left], size: ctx.size[left], counts: null };
    ctx.total.calls += quiet.size;
    ctx.solved.set(left, quiet);
    return quiet;
  }

  calls.push(name(left));
  ctx.total.calls++;
  add(ctx, new Map([[left, 1]]));
  vars.set('calls', big(ctx.total.calls));
  if (left === 0) {
    if (live(ctx)) {
      times.mark(0, 'found');
      yield v.frame(8, `${name(0)}: nothing is left to pay, so no more coins are needed. Return 0.`);
    }
    calls.pop();
    const zero = { value: 0, size: 1, counts: new Map([[0, 1]]) };
    ctx.solved.set(0, zero);
    return zero;
  }

  let best = -1;
  let size = 1;
  const counts = new Map<number, number>([[left, 1]]);
  let tracked = true;
  vars.set('best', '−1 (none yet)');
  if (live(ctx)) {
    times.pointer('left', left).mark(left, 'active');
    yield v.frame(10, `${name(left)}: the fewest coins that pay exactly ${left}. Try every coin as the next one paid, and keep the best of the leftovers.`);
  }

  for (let k = 0; k < coins.length; k++) {
    const coin = coins[k];
    if (coin > left) {
      if (live(ctx)) {
        coinRow.pointer('coin', k).mark(k, 'muted');
        times.pointer('left', left).mark(left, 'active');
        yield v.frame(12, `Coin ${coin} is larger than ${left}, so it can't be paid here.`);
      }
      continue;
    }
    const sub = yield* fewest(ctx, left - coin);
    size += sub.size;
    if (sub.counts && tracked) {
      for (const [a, t] of sub.counts) counts.set(a, (counts.get(a) ?? 0) + t);
    } else {
      tracked = false;
    }
    const before = best;
    if (sub.value !== -1 && (best === -1 || sub.value + 1 < best)) best = sub.value + 1;
    vars.set('best', best === -1 ? '−1 (none yet)' : best);
    if (live(ctx)) {
      coinRow.pointer('coin', k).mark(k, 'active');
      times.pointer('left', left).mark(left, 'active').mark(left - coin, 'compare');
      vars.set('rest', sub.value).mark('rest', 'compare');
      if (sub.value === -1) {
        yield v.frame(14, `Back in ${name(left)}: ${name(left - coin)} = −1, the leftover ${left - coin} can't be paid, so coin ${coin} leads nowhere.`);
      } else if (best !== before) {
        vars.mark('best', 'found');
        yield v.frame(
          15,
          before === -1
            ? `Back in ${name(left)}: a ${coin} plus the best way to pay ${left - coin} (${coinsText(sub.value)}) is the first way found: best = ${best}.`
            : `Back in ${name(left)}: a ${coin} plus ${coinsText(sub.value)} for the leftover is ${best}, fewer than ${before}: best = ${best}.`,
        );
      } else {
        yield v.frame(14, `Back in ${name(left)}: a ${coin} first costs ${sub.value} + 1 = ${sub.value + 1}, which doesn't beat best = ${best}.`);
      }
    }
  }

  if (live(ctx)) {
    coinRow.pointer('coin', null);
    times.pointer('left', left).mark(left, best === -1 ? 'bad' : 'found');
    vars.set('best', best).mark('best', best === -1 ? 'bad' : 'found');
    yield v.frame(
      19,
      best === -1
        ? `No coin leaves a payable amount, so ${name(left)} = −1. Return it to the caller.`
        : `${name(left)} = ${best}. Return it to the caller.`,
    );
  }
  calls.pop();
  const result = { value: best, size, counts: tracked ? counts : null };
  ctx.solved.set(left, result);
  return result;
}

const trace: TraceFn<{ coins: number[]; amount: number }> = function* ({ coins, amount }, v) {
  const value = new Array<number>(amount + 1).fill(-1);
  const size = new Array<number>(amount + 1).fill(1);
  value[0] = 0;
  for (let a = 1; a <= amount; a++) {
    for (const coin of coins) {
      if (coin > a) continue;
      size[a] += size[a - coin];
      if (value[a - coin] !== -1 && (value[a] === -1 || value[a - coin] + 1 < value[a])) value[a] = value[a - coin] + 1;
    }
  }

  const coinRow = v.array('coins', coins);
  const times = v.array('times fewest(a) ran  (a = amount still to pay)', new Array<null>(amount + 1).fill(null));
  const vars = v.vars();
  const calls = v.stack('call stack');
  const ctx: Ctx = {
    v, coins, coinRow, times, vars, calls, solved: new Map(), tally: new Map(), value, size, total: { calls: 0 }, budget: { left: FRAME_BUDGET },
  };
  vars.set('calls', 0);
  yield v.frame(
    3,
    'fewest(left) is the smallest number of coins that pay exactly left. Whichever coin is paid next, the rest must be paid as cheaply as possible, so fewest(left) = 1 + the smallest fewest(left − coin), and fewest(0) = 0.',
  );

  const answer = yield* fewest(ctx, amount);
  const skipped = ctx.budget.left < 0;
  if (skipped) {
    const exact = new Array<number>(amount + 1).fill(0);
    exact[amount] = 1;
    for (let a = amount; a > 0; a--) {
      if (exact[a] === 0) continue;
      for (const coin of coins) if (coin <= a) exact[a - coin] += exact[a];
    }
    for (let a = 0; a <= amount; a++) {
      times.set(a, exact[a] === 0 ? null : exact[a] < 1e9 ? exact[a] : big(exact[a]));
      times.keep(a, exact[a] > 1 ? 'bad' : null);
    }
  }
  coinRow.pointer('coin', null);
  times.pointer('left', null);
  vars.set('calls', big(ctx.total.calls)).mark('calls', 'active');
  yield v.frame(
    3,
    `${skipped ? 'The animation skipped the later calls, but the counters are exact. ' : ''}The answer is ${answer.value}, after ${big(ctx.total.calls)} call${ctx.total.calls === 1 ? '' : 's'} for only ${amount + 1 > 1 ? `${big(countAsked(coins, amount))} different amounts` : 'one amount'}. With coins [1, 2, 5] and amount 100 the calls already reach about 2.2·10²³, and the amounts here go up to 10⁴.`,
  );
  return answer.value;
};

function countAsked(coins: number[], amount: number): number {
  const asked = new Array<boolean>(amount + 1).fill(false);
  asked[amount] = true;
  let total = 0;
  for (let a = amount; a >= 0; a--) {
    if (!asked[a]) continue;
    total++;
    for (const coin of coins) if (a > 0 && coin <= a) asked[a - coin] = true;
  }
  return total;
}

export default trace;
