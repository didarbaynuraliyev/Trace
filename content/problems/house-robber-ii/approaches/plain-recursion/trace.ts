import type { ArrayHandle, Frame, MapHandle, SeqHandle, TraceFn, VarsHandle, Viz } from '@viz';

interface Result {
  value: number;
  counts: Map<string, number>;
}

interface Ctx {
  v: Viz;
  nums: number[];
  houses: ArrayHandle;
  vars: VarsHandle;
  calls: SeqHandle;
  asked: MapHandle;
  solved: Map<string, Result>;
  times: Map<string, number>;
  total: { calls: number };
}

const name = (i: number, took: boolean) => `best(${i}, ${took})`;

function big(x: number): string {
  if (x < 1e9) return x.toLocaleString('en-US');
  const exponent = Math.floor(Math.log10(x));
  const mantissa = (x / 10 ** exponent).toFixed(1);
  return `about ${mantissa}·10${String(exponent).split('').map((d) => '⁰¹²³⁴⁵⁶⁷⁸⁹'[Number(d)]).join('')}`;
}

function tally(ctx: Ctx, key: string, times: number): number {
  const now = (ctx.times.get(key) ?? 0) + times;
  ctx.times.set(key, now);
  ctx.asked.set(key, now < 1e9 ? now : big(now));
  if (now > 1) ctx.asked.keep(key, 'bad');
  ctx.total.calls += times;
  ctx.vars.set('calls', big(ctx.total.calls));
  return now;
}

function focus(ctx: Ctx, i: number, took: boolean) {
  const n = ctx.nums.length;
  ctx.houses.pointer('i', i < n ? i : null);
  ctx.vars.set('tookFirst', took);
  if (n === 1) return;
  ctx.houses.keep(0, took ? 'found' : null).keep(n - 1, took ? 'muted' : null);
}

function* best(ctx: Ctx, i: number, took: boolean, site: number): Generator<Frame, Result, void> {
  const { v, nums, houses, vars, calls, asked } = ctx;
  const n = nums.length;
  const key = name(i, took);
  const base = i >= n || (i === n - 1 && took);
  const known = ctx.solved.get(key);
  if (known && !base) {
    for (const [k, times] of known.counts) tally(ctx, k, times);
    const size = [...known.counts.values()].reduce((a, b) => a + b, 0);
    asked.mark(key, 'bad');
    vars.mark('calls', 'bad');
    houses.mark(i, 'bad');
    yield v.frame(
      site,
      `${key} again. It was fully solved before (${known.value}), but plain recursion keeps no notes, so its whole subtree of ${big(size)} calls runs again.`,
    );
    return known;
  }

  calls.push(key);
  const times = tally(ctx, key, 1);
  focus(ctx, i, took);
  asked.mark(key, times > 1 ? 'bad' : 'active');
  if (i >= n) {
    yield v.frame(8, `${key}: there are no houses left from ${i} on, so the haul is 0.`);
    calls.pop();
    const result = { value: 0, counts: new Map([[key, 1]]) };
    ctx.solved.set(key, result);
    return result;
  }
  if (i === n - 1 && took) {
    houses.mark(i, 'bad');
    yield v.frame(
      11,
      `${key}: house ${i} is the last one, and house 0 was robbed. They are neighbours round the circle, so house ${i} must stay untouched: 0.`,
    );
    calls.pop();
    const result = { value: 0, counts: new Map([[key, 1]]) };
    ctx.solved.set(key, result);
    return result;
  }

  houses.mark(i, 'active');
  const offLimits = took && n > 1 ? `, with house ${n - 1} off-limits because house 0 was robbed` : '';
  yield v.frame(
    13,
    `${key}: the most money from ${i === n - 1 ? `house ${i} alone` : `houses ${i}..${n - 1}`}${offLimits}. First option: skip house ${i} and ask ${name(i + 1, took)}.`,
  );
  const skip = yield* best(ctx, i + 1, took, 13);

  const next = took || i === 0;
  focus(ctx, i, took);
  houses.mark(i, 'active');
  vars.set('skip', skip.value).mark('skip', 'compare');
  const flip = i === 0 && n > 1
    ? ` Robbing house 0 makes its other neighbour, house ${n - 1}, off-limits, so tookFirst becomes true.`
    : '';
  yield v.frame(
    14,
    `Back in ${key}: skipping gives ${skip.value}. Second option: rob house ${i} (${nums[i]})${i + 1 < n ? `, leave house ${i + 1} alone` : ''} and ask ${name(i + 2, next)}.${flip}`,
  );
  const rob = yield* best(ctx, i + 2, next, 14);

  const robbed = nums[i] + rob.value;
  const value = Math.max(skip.value, robbed);
  focus(ctx, i, took);
  houses.mark(i, robbed >= skip.value ? 'found' : 'muted');
  vars.set('skip', skip.value).set('rob', robbed).mark('skip', 'compare').mark('rob', 'compare');
  asked.mark(key, 'found');
  yield v.frame(
    15,
    `${key} = max(skip ${skip.value}, rob ${nums[i]} + ${rob.value} = ${robbed}) = ${value}. Return it to the caller.`,
  );
  calls.pop();

  const counts = new Map<string, number>([[key, 1]]);
  for (const part of [skip.counts, rob.counts]) {
    for (const [k, c] of part) counts.set(k, (counts.get(k) ?? 0) + c);
  }
  const result = { value, counts };
  ctx.solved.set(key, result);
  return result;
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
  const vars = v.vars();
  const calls = v.stack('call stack');
  const asked = v.map('times each call ran');
  const ctx: Ctx = { v, nums, houses, vars, calls, asked, solved: new Map(), times: new Map(), total: { calls: 0 } };
  vars.set('calls', 0).set('tookFirst', false);
  yield v.frame(
    3,
    'best(i, tookFirst) is the most money from houses i to the end. Skip house i, or rob it and jump over its neighbour, as on a straight street. The circle adds one rule: once house 0 is robbed, the last house is off-limits.',
  );

  const answer = yield* best(ctx, 0, false, 3);
  focus(ctx, n, false);
  vars.mark('calls', 'active');
  yield v.frame(
    3,
    `The answer is ${answer.value}, after ${big(ctx.total.calls)} calls for only ${ctx.times.size} different questions (i, tookFirst). The calls still grow like the Fibonacci numbers: ${big(plainCalls(100))} for 100 houses.`,
  );
  return answer.value;
};

export default trace;
