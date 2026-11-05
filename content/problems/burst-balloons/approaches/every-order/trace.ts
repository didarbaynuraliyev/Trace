import type { ArrayHandle, Frame, SeqHandle, TraceFn, VarsHandle, Viz } from '@viz';

const FRAME_BUDGET = 1500;
const SUPERSCRIPT = '⁰¹²³⁴⁵⁶⁷⁸⁹';

function big(x: number): string {
  if (!Number.isFinite(x)) return 'more than 10³⁰⁸';
  if (x < 1e9) return Math.round(x).toLocaleString('en-US');
  const exponent = Math.floor(Math.log10(x));
  const mantissa = (x / 10 ** exponent).toFixed(1);
  return `about ${mantissa}·10${String(exponent).split('').map((d) => SUPERSCRIPT[Number(d)]).join('')}`;
}

function intervalAnswer(nums: number[]): number {
  const n = nums.length;
  const vals = [1, ...nums, 1];
  const best = Array.from({ length: n + 2 }, () => new Array<number>(n + 2).fill(0));
  for (let len = 1; len <= n; len++) {
    for (let l = 1; l + len - 1 <= n; l++) {
      const r = l + len - 1;
      for (let last = l; last <= r; last++) {
        best[l][r] = Math.max(best[l][r], vals[l - 1] * vals[last] * vals[r + 1] + best[l][last - 1] + best[last + 1][r]);
      }
    }
  }
  return best[1][n];
}

interface Ctx {
  v: Viz;
  nums: number[];
  arr: ArrayHandle;
  vars: VarsHandle;
  stack: SeqHandle;
  subtree: number[];
  solved: Map<string, number>;
  total: { calls: number; repeated: number };
  budget: { left: number };
  stopped: boolean;
  explained: boolean;
}

function live(ctx: Ctx): boolean {
  return ctx.budget.left-- > 0;
}

const show = (ctx: Ctx, row: number[]) =>
  row.length <= 8
    ? `[${row.map((k) => ctx.nums[k]).join(', ')}]`
    : `[${row.slice(0, 6).map((k) => ctx.nums[k]).join(', ')}, … ${row.length} in all]`;

function* burstAll(ctx: Ctx, row: number[]): Generator<Frame, number, void> {
  const { v, nums, arr, vars, stack, total } = ctx;
  const k = row.length;
  const key = row.join(',');
  const known = ctx.solved.get(key);
  if (known !== undefined) {
    const size = ctx.subtree[k];
    total.calls += size;
    total.repeated += size;
    vars.set('calls', big(total.calls)).set('repeated calls', big(total.repeated));
    if (k > 0 && live(ctx)) {
      for (const idx of row) arr.mark(idx, 'bad');
      vars.mark('repeated calls', 'bad');
      const why = !ctx.explained
        ? ' A different order of the earlier bursts left exactly the same balloons standing, and they pay the same no matter how you got here.'
        : '';
      ctx.explained = true;
      yield v.frame(
        16,
        `burstAll(${show(ctx, row)}) again: best ${known}, worked out before.${why} Plain recursion keeps no notes, so its whole subtree of ${big(size)} call${size === 1 ? '' : 's'} runs again.`,
      );
    }
    return known;
  }
  if (ctx.budget.left <= 0) {
    ctx.stopped = true;
    return 0;
  }

  total.calls++;
  vars.set('calls', big(total.calls));
  stack.push(`burstAll(${show(ctx, row)})`);
  if (k === 0) {
    if (live(ctx)) yield v.frame(19, 'burstAll([]): every balloon is gone, so there is nothing more to earn. Return 0.');
    ctx.solved.set(key, 0);
    stack.pop();
    return 0;
  }
  if (live(ctx)) {
    for (const idx of row) arr.mark(idx, 'active');
    yield v.frame(
      11,
      k === 1
        ? `burstAll(${show(ctx, row)}): only one balloon is left, so it is the next and last one to burst.`
        : `burstAll(${show(ctx, row)}): try each of the ${k} balloons as the next one to burst, and burst the rest in the best order.`,
    );
  }

  let best = 0;
  for (let i = 0; i < k; i++) {
    const left = i > 0 ? nums[row[i - 1]] : 1;
    const right = i + 1 < k ? nums[row[i + 1]] : 1;
    const x = nums[row[i]];
    const pays = left * x * right;
    if (live(ctx)) {
      arr.pointer('burst', row[i]).mark(row[i], 'active');
      if (i > 0) arr.mark(row[i - 1], 'compare');
      if (i + 1 < k) arr.mark(row[i + 1], 'compare');
      vars.set('row', show(ctx, row));
      yield v.frame(
        15,
        `Burst ${x} next. Its nearest standing neighbours are ${i > 0 ? left : '1 (none on the left)'} and ${i + 1 < k ? right : '1 (none on the right)'}, so it pays ${left}·${x}·${right} = ${pays}.`,
      );
    }
    arr.keep(row[i], 'muted');
    const rest = row.slice(0, i).concat(row.slice(i + 1));
    const sub = yield* burstAll(ctx, rest);
    if (ctx.stopped) {
      stack.pop();
      return 0;
    }
    arr.keep(row[i], null);
    const before = best;
    best = Math.max(best, pays + sub);
    if (live(ctx)) {
      arr.pointer('burst', row[i]).mark(row[i], 'active');
      vars.set('row', show(ctx, row)).set('best', best).mark('best', best > before ? 'found' : 'compare');
      yield v.frame(
        16,
        `Back in burstAll(${show(ctx, row)}): ${x} first pays ${pays} + ${sub} for the rest = ${pays + sub}. best = max(${before}, ${pays + sub}) = ${best}. Put ${x} back${i + 1 < k ? ' and try the next one' : ''}.`,
      );
    }
  }

  ctx.solved.set(key, best);
  if (live(ctx)) {
    arr.pointer('burst', null);
    yield v.frame(19, `Every first burst was tried, so burstAll(${show(ctx, row)}) returns ${best}.`);
  }
  stack.pop();
  return best;
}

const trace: TraceFn<{ nums: number[] }> = function* ({ nums }, v) {
  const n = nums.length;
  const arr = v.array('nums  (faded = already burst on this path)', nums);
  const vars = v.vars();
  const stack = v.stack('call stack');
  const subtree = [1];
  for (let k = 1; k <= n; k++) subtree.push(1 + k * subtree[k - 1]);
  const ctx: Ctx = {
    v,
    nums,
    arr,
    vars,
    stack,
    subtree,
    solved: new Map(),
    total: { calls: 0, repeated: 0 },
    budget: { left: FRAME_BUDGET },
    stopped: false,
    explained: false,
  };
  vars.set('calls', 0).set('repeated calls', 0);
  yield v.frame(7, 'Try every order: burst any balloon first, then solve what is left the same way. A burst pays its value times its nearest standing neighbours, with 1 past either end.');

  let answer = yield* burstAll(ctx, nums.map((_, i) => i));
  const calls = subtree[n];
  const sets = 2 ** n;
  arr.pointer('burst', null);
  for (let i = 0; i < n; i++) arr.keep(i, null);
  if (ctx.stopped) answer = intervalAnswer(nums);
  vars.set('row', show(ctx, nums.map((_, i) => i))).set('best', answer);
  vars.set('calls', big(calls)).set('repeated calls', big(calls - sets)).mark('calls', 'active');
  if (ctx.stopped) {
    yield v.frame(
      7,
      `The animation stops here: trying every order of ${n} balloons takes ${big(calls)} calls, though only 2${n <= 9 ? SUPERSCRIPT[n] : `^${n}`} = ${big(sets)} different sets of balloons can ever be left standing. The answer, from the interval table, is ${answer}.`,
    );
    return answer;
  }
  yield v.frame(
    7,
    `The answer is ${answer}, after ${big(calls)} call${calls === 1 ? '' : 's'}, though only ${big(sets)} different sets of balloons can be left standing. The calls grow like n!: about 9.9·10⁶ for 10 balloons, and far more than 10³⁰⁸ for 300.`,
  );
  return answer;
};

export default trace;
