import type { ArrayHandle, Frame, MapHandle, TraceFn, VarsHandle, Viz } from '@viz';

const LIMIT = 1500;

interface Ctx {
  v: Viz;
  nums: number[];
  arr: ArrayHandle;
  picks: ArrayHandle;
  vars: VarsHandle;
  found: MapHandle;
  chosen: number[];
  previous: number[] | null;
  result: number[][];
  calls: number;
  built: number;
  thrown: number;
  frames: number;
  shownRepeat: boolean;
  shownDoomed: boolean;
}

const fmt = (xs: readonly number[]) => `[${xs.join(', ')}]`;
const plural = (count: number, word: string) => `${count} ${word}${count === 1 ? '' : 's'}`;
const factorial = (n: number): number => (n <= 1 ? 1 : n * factorial(n - 1));

function* show(ctx: Ctx, line: number, note: string): Generator<Frame, void, void> {
  if (ctx.frames >= LIMIT) return;
  ctx.frames++;
  yield ctx.v.frame(line, note);
}

const trace: TraceFn<{ nums: number[] }> = function* ({ nums }, v) {
  const n = nums.length;
  const ctx: Ctx = {
    v,
    nums,
    arr: v.array('nums', nums),
    picks: v.array('picks  (an index into nums for every position)', nums.map(() => null)),
    vars: v.vars(),
    found: v.map('result'),
    chosen: new Array(n).fill(0),
    previous: null,
    result: [],
    calls: 0,
    built: 0,
    thrown: 0,
    frames: 0,
    shownRepeat: false,
    shownDoomed: false,
  };
  ctx.vars.set('calls', 0).set('sequences built', 0).set('thrown away', 0).set('kept', 0);
  yield* show(
    ctx,
    4,
    n === 1
      ? 'Ignore repeats while building: every position may pick any index, and only full sequences are checked. With one number there is just 1^1 = 1 sequence.'
      : `Ignore repeats while building: every position may pick any of the ${n} indices, which gives ${n}^${n} = ${n ** n} sequences, and only full sequences are checked.`,
  );
  yield* fill(ctx, 0);

  ctx.picks.pointer('pos', null);
  ctx.vars.mark('sequences built', 'active');
  if (ctx.thrown) ctx.vars.mark('thrown away', 'bad');
  const skipped = ctx.frames >= LIMIT ? 'The animation skipped the later sequences, which repeat the same pattern. ' : '';
  const best = [...Array(n + 1).keys()].reduce((sum, d) => sum + factorial(n) / factorial(n - d), 0);
  yield v.frame(
    5,
    `${skipped}${plural(ctx.calls, 'call')} built ${plural(ctx.built, 'sequence')} to keep ${ctx.result.length}, so ${ctx.thrown} ${ctx.thrown === 1 ? 'was' : 'were'} thrown away. The used[] search makes ${plural(best, 'call')} and never builds a repeat. At n = 6 this is 55,987 calls and 46,656 sequences for 720 orderings.`,
  );
  return ctx.result;
};

function* fill(ctx: Ctx, pos: number): Generator<Frame, void, void> {
  const { nums, picks, chosen } = ctx;
  const n = nums.length;
  ctx.calls++;
  ctx.vars.set('calls', ctx.calls);
  if (pos === n) {
    yield* check(ctx);
    return;
  }
  for (let i = 0; i < n; i++) {
    chosen[pos] = i;
    picks.set(pos, i);
    for (let p = pos + 1; p < n; p++) picks.set(p, null);
    if (ctx.built === 0) {
      picks.pointer('pos', pos).mark(pos, 'active');
      ctx.arr.mark(i, 'active');
      const earlier = chosen.slice(0, pos).indexOf(i);
      if (earlier >= 0 && !ctx.shownRepeat) {
        ctx.shownRepeat = true;
        picks.mark(earlier, 'compare');
        yield* show(
          ctx,
          20,
          `Position ${pos} picks index ${i} again: ${nums[i]} is already at position ${earlier}. Nothing checks that until the sequence is full.`,
        );
      } else {
        yield* show(
          ctx,
          20,
          `Position ${pos} picks index ${i}, so the sequence ${pos === n - 1 ? 'is' : 'starts'} ${fmt(chosen.slice(0, pos + 1).map((j) => nums[j]))}.`,
        );
      }
    }
    yield* fill(ctx, pos + 1);
  }
}

function* check(ctx: Ctx): Generator<Frame, void, void> {
  const { nums, picks, vars, chosen } = ctx;
  const n = nums.length;
  ctx.built++;
  const current = [...chosen];
  const values = current.map((i) => nums[i]);
  const prev = ctx.previous;
  ctx.previous = current;
  let changed = 0;
  if (prev) while (changed < n && prev[changed] === current[changed]) changed++;
  picks.setAll(current).pointer('pos', null);
  vars.set('sequences built', ctx.built).mark('sequences built', 'active');

  const seenAt = new Map<number, number>();
  let clash: [number, number] | null = null;
  for (let p = 0; p < n; p++) {
    const first = seenAt.get(current[p]);
    if (first !== undefined) {
      clash = [first, p];
      break;
    }
    seenAt.set(current[p], p);
  }

  if (clash) {
    const [a, b] = clash;
    ctx.thrown++;
    vars.set('thrown away', ctx.thrown).mark('thrown away', 'bad');
    picks.mark(a, 'compare').mark(b, 'bad');
    ctx.arr.mark(current[b], 'bad');
    let note: string;
    if (ctx.thrown === 1) {
      note = `The sequence is full: picks ${fmt(current)}, values ${fmt(values)}. Only now does allDifferent look, and index ${current[b]} appears at positions ${a} and ${b}. Return false: thrown away.`;
    } else if (prev && b < changed) {
      if (!ctx.shownDoomed) {
        ctx.shownDoomed = true;
        note = `${fmt(values)} fails on the same repeat: positions ${a} and ${b} are unchanged, and only position ${changed} was picked again. Every sequence starting ${fmt(values.slice(0, b + 1))} was doomed as soon as position ${b} picked ${values[b]}.`;
      } else {
        note = `${fmt(values)}: the same repeat at positions ${a} and ${b}. Another sequence built for nothing.`;
      }
    } else {
      note = `${fmt(values)}: ${nums[current[b]]} appears at positions ${a} and ${b}, so allDifferent returns false.`;
    }
    yield* show(ctx, 29, note);
    return;
  }

  ctx.result.push(values);
  const k = ctx.result.length - 1;
  ctx.found.set(k, values).mark(k, 'found');
  vars.set('kept', ctx.result.length).mark('kept', 'found');
  picks.mark(
    current.map((_, p) => p),
    'found',
  );
  yield* show(
    ctx,
    15,
    ctx.result.length === 1
      ? `Picks ${fmt(current)} use every index once, so allDifferent returns true: store the ordering ${fmt(values)}.`
      : `${fmt(values)} has no repeat: ordering #${ctx.result.length}.`,
  );
}

export default trace;
