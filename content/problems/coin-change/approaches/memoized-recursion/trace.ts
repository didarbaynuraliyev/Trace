import type { ArrayHandle, Frame, SeqHandle, TraceFn, VarsHandle, Viz } from '@viz';

const FRAME_BUDGET = 1500;
const DEPTH_LIMIT = 1000;
const SUPERSCRIPT = '⁰¹²³⁴⁵⁶⁷⁸⁹';

interface Ctx {
  v: Viz;
  coins: number[];
  coinRow: ArrayHandle;
  memo: ArrayHandle;
  vars: VarsHandle;
  calls: SeqHandle;
  values: number[];
  total: { calls: number; hits: number; depth: number };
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

function store(ctx: Ctx, left: number, best: number) {
  ctx.values[left] = best;
  ctx.memo.set(left, best).keep(left, best === -1 ? 'bad' : 'done');
}

function finish(ctx: Ctx, top: number): number {
  const { coins, values, total } = ctx;
  const base = ctx.calls.length;
  const stack: { left: number; k: number; best: number }[] = [];
  let ret = 0;
  const call = (left: number): boolean => {
    total.calls++;
    total.depth = Math.max(total.depth, base + stack.length + 1);
    if (left === 0) {
      ret = 0;
      return false;
    }
    if (values[left] !== 0) {
      total.hits++;
      ret = values[left];
      return false;
    }
    stack.push({ left, k: 0, best: -1 });
    return true;
  };
  if (!call(top)) return ret;
  let returning = false;
  while (stack.length > 0) {
    const f = stack[stack.length - 1];
    if (returning) {
      if (ret !== -1 && (f.best === -1 || ret + 1 < f.best)) f.best = ret + 1;
      f.k++;
      returning = false;
    }
    while (f.k < coins.length && coins[f.k] > f.left) f.k++;
    if (f.k < coins.length) {
      if (!call(f.left - coins[f.k])) returning = true;
      continue;
    }
    store(ctx, f.left, f.best);
    ret = f.best;
    stack.pop();
    returning = true;
  }
  return ret;
}

function* fewest(ctx: Ctx, left: number): Generator<Frame, number, void> {
  const { v, coins, coinRow, memo, vars, calls, values } = ctx;
  if (calls.length >= DEPTH_LIMIT) ctx.budget.left = -1;
  if (ctx.budget.left <= 0) return finish(ctx, left);

  ctx.total.calls++;
  vars.set('calls', ctx.total.calls);
  calls.push(name(left));
  ctx.total.depth = Math.max(ctx.total.depth, calls.length);
  if (left === 0) {
    if (live(ctx)) {
      memo.mark(0, 'active');
      yield v.frame(9, `${name(0)}: nothing is left to pay, so no more coins are needed. Return 0.`);
    }
    calls.pop();
    return 0;
  }
  if (values[left] !== 0) {
    ctx.total.hits++;
    if (live(ctx)) {
      memo.mark(left, 'found');
      vars.set('memo hits', ctx.total.hits).mark('memo hits', 'found');
      yield v.frame(
        12,
        `${name(left)} was already worked out: memo[${left}] = ${values[left]} (${coinsText(values[left])}). Return it at once instead of trying every coin again.`,
      );
    }
    calls.pop();
    return values[left];
  }

  let best = -1;
  vars.set('best', '−1 (none yet)');
  if (live(ctx)) {
    memo.pointer('left', left).mark(left, 'active');
    yield v.frame(14, `memo[${left}] is still 0, so work out ${name(left)}: try every coin as the next one paid, and keep the best of the leftovers.`);
  }

  for (let k = 0; k < coins.length; k++) {
    const coin = coins[k];
    if (coin > left) {
      if (live(ctx)) {
        coinRow.pointer('coin', k).mark(k, 'muted');
        memo.pointer('left', left).mark(left, 'active');
        yield v.frame(16, `Coin ${coin} is larger than ${left}, so it can't be paid here.`);
      }
      continue;
    }
    const rest = yield* fewest(ctx, left - coin);
    const before = best;
    if (rest !== -1 && (best === -1 || rest + 1 < best)) best = rest + 1;
    vars.set('best', best === -1 ? '−1 (none yet)' : best);
    if (live(ctx)) {
      coinRow.pointer('coin', k).mark(k, 'active');
      memo.pointer('left', left).mark(left, 'active').mark(left - coin, 'compare');
      vars.set('rest', rest).mark('rest', 'compare');
      if (rest === -1) {
        yield v.frame(18, `Back in ${name(left)}: ${name(left - coin)} = −1, the leftover ${left - coin} can't be paid, so coin ${coin} leads nowhere.`);
      } else if (best !== before) {
        vars.mark('best', 'found');
        yield v.frame(
          19,
          before === -1
            ? `Back in ${name(left)}: a ${coin} plus the best way to pay ${left - coin} (${coinsText(rest)}) is the first way found: best = ${best}.`
            : `Back in ${name(left)}: a ${coin} plus ${coinsText(rest)} for the leftover is ${best}, fewer than ${before}: best = ${best}.`,
        );
      } else {
        yield v.frame(18, `Back in ${name(left)}: a ${coin} first costs ${rest} + 1 = ${rest + 1}, which doesn't beat best = ${best}.`);
      }
    }
  }

  store(ctx, left, best);
  if (live(ctx)) {
    coinRow.pointer('coin', null);
    memo.pointer('left', left).mark(left, 'active');
    vars.set('best', best).mark('best', best === -1 ? 'bad' : 'found');
    yield v.frame(23, `memo[${left}] = ${best}. Written down, so every later ${name(left)} is a single lookup.`);
  }
  memo.pointer('left', null);
  calls.pop();
  return best;
}

function plainCalls(coins: number[], amount: number): number {
  const size = new Array<number>(amount + 1).fill(1);
  for (let a = 1; a <= amount; a++) {
    for (const coin of coins) if (coin <= a) size[a] += size[a - coin];
  }
  return size[amount];
}

const trace: TraceFn<{ coins: number[]; amount: number }> = function* ({ coins, amount }, v) {
  const coinRow = v.array('coins', coins);
  const values = new Array<number>(amount + 1).fill(0);
  const memo = v.array('memo[a]  (fewest(a) once known, 0 = not yet)', values);
  const vars = v.vars();
  const calls = v.stack('call stack');
  const ctx: Ctx = {
    v, coins, coinRow, memo, vars, calls, values, total: { calls: 0, hits: 0, depth: 0 }, budget: { left: FRAME_BUDGET },
  };
  vars.set('calls', 0).set('memo hits', 0);
  memo.keep(0, 'muted');
  yield v.frame(
    3,
    'fewest(left) = 1 + the smallest fewest(left − coin), with fewest(0) = 0, but every answer is written into memo. Any amount above 0 needs at least one coin or is −1, so 0 safely means "not worked out yet". Slot 0 is the base case and is never used.',
  );

  const answer = yield* fewest(ctx, amount);
  const skipped = ctx.budget.left < 0;
  coinRow.pointer('coin', null);
  if (amount > 0 && answer !== -1) memo.mark(amount, 'found');
  vars.set('calls', ctx.total.calls).set('memo hits', ctx.total.hits).mark('calls', 'active');
  yield v.frame(
    4,
    `${skipped ? 'The animation skipped the later calls, but the counters are exact. ' : ''}The answer is ${answer}, after ${big(ctx.total.calls)} call${ctx.total.calls === 1 ? '' : 's'}: each amount was worked out once. Plain recursion needs ${big(plainCalls(coins, amount))} calls here. The memo has ${big(amount + 1)} slots, like the table, and the calls went ${big(ctx.total.depth)} deep; with a coin of 1 and amount 10⁴ that is 10⁴ nested calls.`,
  );
  return answer;
};

export default trace;
