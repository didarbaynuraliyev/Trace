import type { ArrayHandle, Frame, GridHandle, SeqHandle, TraceFn, VarsHandle, Viz } from '@viz';

const FRAME_BUDGET = 1500;
const DEPTH_LIMIT = 1000;
const TIMES_LIMIT = 30;
const SUPERSCRIPT = '⁰¹²³⁴⁵⁶⁷⁸⁹';

function big(x: number): string {
  if (!Number.isFinite(x)) return 'more than 10³⁰⁸';
  if (x < 1e9) return Math.round(x).toLocaleString('en-US');
  const exponent = Math.floor(Math.log10(x));
  const mantissa = (x / 10 ** exponent).toFixed(1);
  return `about ${mantissa}·10${String(exponent).split('').map((d) => SUPERSCRIPT[Number(d)]).join('')}`;
}

const power = (k: number) => String(k).split('').map((d) => SUPERSCRIPT[Number(d)]).join('');

interface Ctx {
  v: Viz;
  vals: number[];
  arr: ArrayHandle;
  times: GridHandle | null;
  tally: number[][];
  vars: VarsHandle;
  stack: SeqHandle;
  best: number[][];
  solved: boolean[][];
  total: { calls: number; repeated: number };
  budget: { left: number };
  explained: boolean;
}

const name = (l: number, r: number) => `solve(${l}, ${r})`;

function live(ctx: Ctx): boolean {
  return ctx.budget.left-- > 0;
}

function table(vals: number[], n: number): number[][] {
  const best = Array.from({ length: n + 2 }, () => new Array<number>(n + 2).fill(0));
  for (let len = 1; len <= n; len++) {
    for (let l = 1; l + len - 1 <= n; l++) {
      const r = l + len - 1;
      for (let last = l; last <= r; last++) {
        best[l][r] = Math.max(best[l][r], vals[l - 1] * vals[last] * vals[r + 1] + best[l][last - 1] + best[last + 1][r]);
      }
    }
  }
  return best;
}

function spread(n: number, l0: number, r0: number, times: number): number[][] {
  const count = Array.from({ length: n + 2 }, () => new Array<number>(n + 2).fill(0));
  count[l0][r0] = times;
  for (let len = r0 - l0 + 1; len >= 2; len--) {
    for (let l = l0; l + len - 1 <= r0; l++) {
      const r = l + len - 1;
      const here = count[l][r];
      if (here === 0) continue;
      for (let last = l; last <= r; last++) {
        if (last > l) count[l][last - 1] += here;
        if (last < r) count[last + 1][r] += here;
      }
    }
  }
  return count;
}

function bump(ctx: Ctx, l0: number, r0: number) {
  if (!ctx.times) return;
  const n = ctx.vals.length - 2;
  const count = spread(n, l0, r0, 1);
  for (let l = l0; l <= r0; l++) {
    for (let r = l; r <= r0; r++) {
      if (count[l][r] === 0) continue;
      ctx.tally[l][r] += count[l][r];
      ctx.times.set(l - 1, r - 1, big(ctx.tally[l][r]));
      if (ctx.tally[l][r] > 1) ctx.times.keep(l - 1, r - 1, 'bad');
    }
  }
}

function* solve(ctx: Ctx, l: number, r: number): Generator<Frame, number, void> {
  const { v, vals, arr, times, vars, stack, total } = ctx;
  if (stack.length >= DEPTH_LIMIT) ctx.budget.left = -1;
  const size = 3 ** Math.max(0, r - l + 1);
  if (ctx.budget.left <= 0) {
    total.calls += size;
    return l > r ? 0 : ctx.best[l][r];
  }
  if (l > r) {
    total.calls++;
    vars.set('calls', big(total.calls));
    return 0;
  }
  if (ctx.solved[l][r]) {
    total.calls += size;
    total.repeated += size / 3;
    bump(ctx, l, r);
    vars.set('calls', big(total.calls)).set('repeated calls', big(total.repeated));
    if (live(ctx)) {
      arr.range(l, r).pointer('last', null);
      times?.mark(l - 1, r - 1, 'bad');
      vars.mark('repeated calls', 'bad');
      const why = !ctx.explained
        ? ` Splitting at the last balloon made the two sides independent, but different splits keep asking for the same range, and nothing remembers the answer.`
        : '';
      ctx.explained = true;
      yield v.frame(
        20,
        `${name(l, r)} again. Its answer (${ctx.best[l][r]}) was worked out before, but its whole subtree of 3${power(r - l + 1)} = ${big(size)} calls runs again.${why}`,
      );
    }
    return ctx.best[l][r];
  }

  total.calls++;
  bump(ctx, l, r);
  stack.push(name(l, r));
  vars.set('calls', big(total.calls));
  if (live(ctx)) {
    arr.range(l, r).pointer('last', null).mark([l - 1, r + 1], 'compare');
    times?.mark(l - 1, r - 1, 'active');
    yield v.frame(
      17,
      l === r
        ? `${name(l, r)}: balloon ${l} is alone in its range, so it bursts last, between the walls ${vals[l - 1]} and ${vals[r + 1]}.`
        : `${name(l, r)}: try each balloon in ${l}..${r} as the last one to burst, between the walls ${vals[l - 1]} and ${vals[r + 1]}.`,
    );
  }

  let best = 0;
  for (let last = l; last <= r; last++) {
    const outside = vals[l - 1] * vals[last] * vals[r + 1];
    const lhs = yield* solve(ctx, l, last - 1);
    const rhs = yield* solve(ctx, last + 1, r);
    const coins = outside + lhs + rhs;
    const before = best;
    best = Math.max(best, coins);
    if (live(ctx)) {
      arr.range(l, r).pointer('last', last).mark(last, 'active').mark([l - 1, r + 1], 'compare');
      times?.mark(l - 1, r - 1, 'active');
      vars.set('best', best).mark('best', best > before ? 'found' : 'compare');
      const leftPart = last > l ? `${name(l, last - 1)} = ${lhs}` : 'an empty left part (0)';
      const rightPart = last < r ? `${name(last + 1, r)} = ${rhs}` : 'an empty right part (0)';
      yield v.frame(
        21,
        `${vals[last]} (#${last}) last: ${vals[l - 1]}·${vals[last]}·${vals[r + 1]} = ${outside}, plus ${leftPart}, plus ${rightPart}: ${coins}. best = max(${before}, ${coins}) = ${best}.`,
      );
    }
  }

  ctx.solved[l][r] = true;
  if (live(ctx)) {
    arr.range(l, r).pointer('last', null);
    times?.mark(l - 1, r - 1, 'found');
    yield v.frame(23, `${name(l, r)} returns ${best}. Nothing writes it down.`);
  }
  stack.pop();
  return best;
}

const trace: TraceFn<{ nums: number[] }> = function* ({ nums }, v) {
  const n = nums.length;
  const vals = [1, ...nums, 1];
  const arr = v.array('vals  (nums with a wall of 1 on each side)', vals);
  const vars = v.vars();
  const labels = Array.from({ length: n }, (_, i) => String(i + 1));
  const times = n <= TIMES_LIMIT
    ? v.grid(
      'times solve(left, right) ran  (rows: left, columns: right)',
      Array.from({ length: n }, () => new Array<string | number>(n).fill('')),
      { rowLabels: labels, colLabels: labels },
    )
    : null;
  if (times) {
    for (let r = 0; r < n; r++) {
      for (let c = 0; c < r; c++) times.keep(r, c, 'muted');
    }
  }
  const stack = v.stack('call stack');
  const ctx: Ctx = {
    v,
    vals,
    arr,
    times,
    tally: Array.from({ length: n + 2 }, () => new Array<number>(n + 2).fill(0)),
    vars,
    stack,
    best: table(vals, n),
    solved: Array.from({ length: n + 2 }, () => new Array<boolean>(n + 2).fill(false)),
    total: { calls: 0, repeated: 0 },
    budget: { left: FRAME_BUDGET },
    explained: false,
  };
  vars.set('calls', 0).set('repeated calls', 0);
  arr.mark([0, n + 1], 'active');
  yield v.frame(
    10,
    'solve(left, right) = most coins from bursting balloons left..right while the balloons just outside stay standing. It tries every balloon as the last to burst and recurses on both sides, with no memo.',
  );

  const answer = yield* solve(ctx, 1, n);
  const skipped = ctx.budget.left <= 0;
  if (times && skipped) {
    const exact = spread(n, 1, n, 1);
    for (let l = 1; l <= n; l++) {
      for (let r = l; r <= n; r++) {
        times.set(l - 1, r - 1, big(exact[l][r]));
        times.keep(l - 1, r - 1, exact[l][r] > 1 ? 'bad' : null);
      }
    }
  }
  const calls = 3 ** n;
  const ranges = (n * (n + 1)) / 2;
  const repeated = 3 ** (n - 1) - ranges;
  arr.range(null).pointer('last', null);
  vars.set('calls', big(calls)).set('repeated calls', big(repeated)).set('best', answer).mark('calls', 'active');
  yield v.frame(
    10,
    `${skipped ? 'The animation skipped the later calls, but the counters are exact. ' : ''}The answer is ${answer}, after 3${power(n)} = ${big(calls)} calls (empty ranges included), yet there are only ${ranges.toLocaleString('en-US')} different non-empty ranges. At n = 300 that is 3³⁰⁰, about 1.4·10¹⁴³ calls, against about 4.5·10⁶ steps for the table.`,
  );
  return answer;
};

export default trace;
