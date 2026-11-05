import type { ArrayHandle, Frame, MapHandle, SeqHandle, TraceFn, VarsHandle, Viz } from '@viz';

const FRAME_BUDGET = 1500;
const SUPERSCRIPT = '⁰¹²³⁴⁵⁶⁷⁸⁹';

interface Result {
  value: boolean;
  size: number;
  counts: Map<string, number> | null;
}

interface Ctx {
  v: Viz;
  nums: number[];
  target: number;
  arr: ArrayHandle;
  asked: MapHandle;
  vars: VarsHandle;
  calls: SeqHandle;
  solved: Map<string, Result>;
  tally: Map<string, number>;
  table: { value: Uint8Array; size: Float64Array } | null;
  total: { calls: number };
  budget: { left: number };
}

const name = (i: number, left: number) => `reach(${i}, ${left})`;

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

function add(ctx: Ctx, counts: Map<string, number>) {
  for (const [key, k] of counts) {
    const now = (ctx.tally.get(key) ?? 0) + k;
    ctx.tally.set(key, now);
    ctx.asked.set(key, now < 1e9 ? now : big(now));
    if (now > 1) ctx.asked.keep(key, 'bad');
  }
}

function quiet(ctx: Ctx, i: number, left: number): Result {
  if (left < 0) return { value: false, size: 1, counts: null };
  const { nums, target } = ctx;
  const n = nums.length;
  const w = target + 1;
  if (!ctx.table) {
    const value = new Uint8Array((n + 1) * w);
    const size = new Float64Array((n + 1) * w);
    for (let r = n; r >= 0; r--) {
      for (let l = 0; l <= target; l++) {
        const at = r * w + l;
        if (l === 0) {
          value[at] = 1;
          size[at] = 1;
        } else if (r === n) {
          size[at] = 1;
        } else {
          const rest = l - nums[r];
          const takeValue = rest >= 0 ? value[(r + 1) * w + rest] : 0;
          const takeSize = rest >= 0 ? size[(r + 1) * w + rest] : 1;
          if (takeValue) {
            value[at] = 1;
            size[at] = 1 + takeSize;
          } else {
            value[at] = value[(r + 1) * w + l];
            size[at] = 1 + takeSize + size[(r + 1) * w + l];
          }
        }
      }
    }
    ctx.table = { value, size };
  }
  return { value: ctx.table.value[i * w + left] === 1, size: ctx.table.size[i * w + left], counts: null };
}

function* reach(ctx: Ctx, i: number, left: number): Generator<Frame, Result, void> {
  const { v, nums, arr, asked, vars, calls } = ctx;
  const n = nums.length;
  const key = name(i, left);
  const known = ctx.solved.get(key);
  if (known) {
    ctx.total.calls += known.size;
    if (known.counts) add(ctx, known.counts);
    vars.set('calls', big(ctx.total.calls));
    if (live(ctx)) {
      asked.mark(key, 'bad');
      vars.mark('calls', 'bad');
      yield v.frame(
        20,
        known.size === 1
          ? `${key} again. It answers ${known.value} at once, but it is still one more call.`
          : `${key} again. It was fully explored before (${known.value}), but plain recursion keeps no notes, so its whole subtree of ${big(known.size)} calls runs again.`,
      );
    }
    return known;
  }
  if (ctx.budget.left <= 0) {
    const result = quiet(ctx, i, left);
    ctx.total.calls += result.size;
    ctx.solved.set(key, result);
    return result;
  }

  calls.push(key);
  ctx.total.calls++;
  add(ctx, new Map([[key, 1]]));
  vars.set('calls', big(ctx.total.calls)).set('left', left);
  if (left === 0) {
    if (live(ctx)) {
      arr.pointer('i', i < n ? i : null);
      asked.mark(key, 'found');
      vars.mark('left', 'found');
      yield v.frame(15, `${key}: nothing is left to collect, so the numbers taken so far add up to exactly the target. Return true.`);
    }
    calls.pop();
    const yes = { value: true, size: 1, counts: new Map([[key, 1]]) };
    ctx.solved.set(key, yes);
    return yes;
  }
  if (i === n || left < 0) {
    if (live(ctx)) {
      arr.pointer('i', i < n ? i : null);
      asked.mark(key, 'bad');
      vars.mark('left', 'bad');
      yield v.frame(
        18,
        left < 0
          ? `${key}: the last number overshot the target by ${-left}. Return false.`
          : `${key}: every number has been decided, but ${left} is still missing. Return false.`,
      );
    }
    calls.pop();
    const no = { value: false, size: 1, counts: new Map([[key, 1]]) };
    ctx.solved.set(key, no);
    return no;
  }

  const x = nums[i];
  if (live(ctx)) {
    arr.pointer('i', i).mark(i, 'active');
    asked.mark(key, 'active');
    yield v.frame(20, `${key}: can some of nums[${i}..] add up to ${left}? First take nums[${i}] = ${x} and ask ${name(i + 1, left - x)}.`);
  }
  const take = yield* reach(ctx, i + 1, left - x);
  let skip: Result | null = null;
  if (take.value) {
    if (live(ctx)) {
      arr.pointer('i', i).mark(i, 'found');
      asked.mark(key, 'found');
      yield v.frame(20, `Back in ${key}: taking ${x} works, so the || stops here and the second branch never runs. Return true.`);
    }
  } else {
    if (live(ctx)) {
      arr.pointer('i', i).mark(i, 'muted');
      asked.mark(key, 'active');
      yield v.frame(20, `Back in ${key}: taking ${x} fails. Now leave it out and ask ${name(i + 1, left)}.`);
    }
    skip = yield* reach(ctx, i + 1, left);
    if (live(ctx)) {
      arr.pointer('i', i).mark(i, skip.value ? 'found' : 'bad');
      asked.mark(key, skip.value ? 'found' : 'bad');
      yield v.frame(
        20,
        skip.value
          ? `Back in ${key}: leaving ${x} out works. Return true.`
          : `Back in ${key}: both branches fail, so no group of nums[${i}..] adds up to ${left}. Return false.`,
      );
    }
  }
  calls.pop();

  const parts = skip ? [take, skip] : [take];
  const counts = new Map<string, number>([[key, 1]]);
  let tracked = true;
  for (const part of parts) {
    if (!part.counts) tracked = false;
    else for (const [k2, t] of part.counts) counts.set(k2, (counts.get(k2) ?? 0) + t);
  }
  const result = { value: take.value || (skip?.value ?? false), size: 1 + take.size + (skip?.size ?? 0), counts: tracked ? counts : null };
  ctx.solved.set(key, result);
  return result;
}

const trace: TraceFn<{ nums: number[] }> = function* ({ nums }, v) {
  const arr = v.array('nums', nums);
  const vars = v.vars();
  const calls = v.stack('call stack');
  const asked = v.map('times each call ran');
  const total = nums.reduce((acc, x) => acc + x, 0);
  vars.set('total', total).mark('total', 'active');
  yield v.frame(7, `The numbers add up to ${total}. Two equal groups would each need half of that.`);
  if (total % 2 !== 0) {
    vars.mark('total', 'bad');
    yield v.frame(8, `${total} is odd, so it can't be split into two equal whole halves: return false without any recursion.`);
    return false;
  }

  const target = total / 2;
  const ctx: Ctx = {
    v, nums, target, arr, asked, vars, calls, solved: new Map(), tally: new Map(), table: null, total: { calls: 0 }, budget: { left: FRAME_BUDGET },
  };
  vars.set('target', target).set('calls', 0);
  yield v.frame(
    10,
    `target = ${target}. reach(i, left) asks whether some of nums[i..] add up to left. Each number is either taken, reach(i + 1, left − nums[i]), or left out, reach(i + 1, left).`,
  );

  const answer = yield* reach(ctx, 0, target);
  const skipped = ctx.budget.left < 0;
  arr.pointer('i', null);
  vars.set('calls', big(ctx.total.calls)).mark('calls', 'active');
  yield v.frame(
    10,
    `${skipped ? 'The animation skipped the later calls, but the call counter is exact. ' : ''}The answer is ${answer.value}, after ${big(ctx.total.calls)} call${ctx.total.calls === 1 ? '' : 's'}. When no group works, every take-or-leave choice gets tried: 2ⁿ⁺¹ − 1 calls if nothing overshoots. With 200 even numbers and an odd target that is about 1.8·10⁶⁰ calls.`,
  );
  return answer.value;
};

export default trace;
