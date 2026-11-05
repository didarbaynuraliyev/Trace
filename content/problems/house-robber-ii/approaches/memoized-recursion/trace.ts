import type { ArrayHandle, Frame, GridHandle, SeqHandle, TraceFn, VarsHandle, Viz } from '@viz';

interface Ctx {
  v: Viz;
  nums: number[];
  houses: ArrayHandle;
  memo: GridHandle;
  vars: VarsHandle;
  calls: SeqHandle;
  values: number[][];
  total: { calls: number; hits: number };
}

const name = (i: number, took: boolean) => `best(${i}, ${took})`;

function big(x: number): string {
  if (x < 1e9) return x.toLocaleString('en-US');
  const exponent = Math.floor(Math.log10(x));
  const mantissa = (x / 10 ** exponent).toFixed(1);
  return `about ${mantissa}·10${String(exponent).split('').map((d) => '⁰¹²³⁴⁵⁶⁷⁸⁹'[Number(d)]).join('')}`;
}

function focus(ctx: Ctx, i: number, took: boolean) {
  const n = ctx.nums.length;
  ctx.houses.pointer('i', i < n ? i : null);
  ctx.memo.pointer('i', i < n ? (took ? 1 : 0) : null, i);
  ctx.vars.set('tookFirst', took);
  if (n === 1) return;
  ctx.houses.keep(0, took ? 'found' : null).keep(n - 1, took ? 'muted' : null);
}

function* best(ctx: Ctx, i: number, took: boolean): Generator<Frame, number, void> {
  const { v, nums, houses, memo, vars, calls, values } = ctx;
  const n = nums.length;
  const key = name(i, took);
  ctx.total.calls++;
  vars.set('calls', ctx.total.calls);
  calls.push(key);
  focus(ctx, i, took);
  if (i >= n) {
    yield v.frame(12, `${key}: there are no houses left from ${i} on, so the haul is 0.`);
    calls.pop();
    return 0;
  }
  if (i === n - 1 && took) {
    houses.mark(i, 'bad');
    yield v.frame(
      15,
      `${key}: house ${i} touches house 0 round the circle, and house 0 was robbed, so house ${i} must stay untouched: 0.`,
    );
    calls.pop();
    return 0;
  }

  const row = took ? 1 : 0;
  if (values[row][i] !== -1) {
    ctx.total.hits++;
    houses.mark(i, 'active');
    memo.mark(row, i, 'found');
    vars.set('memo hits', ctx.total.hits).mark('memo hits', 'found');
    yield v.frame(
      19,
      `${key} was already solved: memo[${row}][${i}] = ${values[row][i]}. Return it at once instead of exploring both choices again.`,
    );
    calls.pop();
    return values[row][i];
  }

  houses.mark(i, 'active');
  memo.mark(row, i, 'active');
  yield v.frame(
    21,
    `memo[${row}][${i}] is still -1, so work it out. First option: skip house ${i} and ask ${name(i + 1, took)}.`,
  );
  const skip = yield* best(ctx, i + 1, took);

  const next = took || i === 0;
  focus(ctx, i, took);
  houses.mark(i, 'active');
  memo.mark(row, i, 'active');
  vars.set('skip', skip).mark('skip', 'compare');
  const flip = i === 0 && n > 1
    ? ` Robbing house 0 rules out house ${n - 1} as well, so this branch switches to row 1, tookFirst = true.`
    : '';
  yield v.frame(
    22,
    `Back in ${key}: skipping gives ${skip}. Second option: rob house ${i} (${nums[i]}) and ask ${name(i + 2, next)}.${flip}`,
  );
  const rob = nums[i] + (yield* best(ctx, i + 2, next));

  values[row][i] = Math.max(skip, rob);
  focus(ctx, i, took);
  houses.mark(i, rob >= skip ? 'found' : 'muted');
  memo.set(row, i, values[row][i]).keep(row, i, 'done').mark(row, i, 'active');
  vars.set('skip', skip).set('rob', rob).mark('skip', 'compare').mark('rob', 'compare');
  yield v.frame(
    23,
    `memo[${row}][${i}] = max(skip ${skip}, rob ${rob}) = ${values[row][i]}. Written down, so every later ${key} is a single lookup.`,
  );
  calls.pop();
  return values[row][i];
}

function plainCalls(n: number): number {
  const memo = new Map<string, number>();
  const calls = (i: number, took: boolean): number => {
    if (i >= n || (i === n - 1 && took)) return 1;
    const key = `${i}|${took}`;
    const known = memo.get(key);
    if (known !== undefined) return known;
    const total = 1 + calls(i + 1, took) + calls(i + 2, took || i === 0);
    memo.set(key, total);
    return total;
  };
  return calls(0, false);
}

const trace: TraceFn<{ nums: number[] }> = function* ({ nums }, v) {
  const n = nums.length;
  const houses = v.array('nums  (house n − 1 touches house 0)', nums);
  const values = [new Array<number>(n).fill(-1), new Array<number>(n).fill(-1)];
  const memo = v.grid('memo  (row = tookFirst, -1 = not solved yet)', values.map((r) => [...r]), {
    rowLabels: ['0: false', '1: true'],
    colLabels: nums.map((_, i) => String(i)),
  });
  const vars = v.vars();
  const calls = v.stack('call stack');
  const ctx: Ctx = { v, nums, houses, memo, vars, calls, values, total: { calls: 0, hits: 0 } };
  vars.set('calls', 0).set('memo hits', 0).set('tookFirst', false);
  yield v.frame(
    5,
    'best(i, tookFirst) = max(skip: best(i + 1), rob: nums[i] + best(i + 2)), where robbing house 0 makes the last house off-limits. memo keeps one row per tookFirst value, all -1 at first, because 0 is a real haul.',
  );

  const answer = yield* best(ctx, 0, false);
  focus(ctx, n, false);
  if (n > 0) memo.keep(0, 0, 'found');
  vars.mark('calls', 'active');
  const split = n > 2
    ? ' Apart from the rob choice at house 0, each row only ever reads itself: tookFirst is settled at house 0 and never changes. So the two rows are really two straight streets, which is what the best approach solves directly.'
    : '';
  yield v.frame(
    7,
    `The answer is ${answer}, after ${ctx.total.calls} calls, because each (house, tookFirst) pair was solved once. Plain recursion needs ${big(plainCalls(n))} calls here.${split}`,
  );
  return answer;
};

export default trace;
