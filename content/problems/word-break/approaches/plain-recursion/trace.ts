import type { ArrayHandle, Frame, SeqHandle, TraceFn, VarsHandle, Viz } from '@viz';

const FRAME_BUDGET = 1500;
const DEPTH_LIMIT = 1000;
const SUPERSCRIPT = '⁰¹²³⁴⁵⁶⁷⁸⁹';

interface Result {
  value: boolean;
  size: number;
  counts: Map<number, number> | null;
}

interface Ctx {
  v: Viz;
  s: string;
  words: string[];
  letters: ArrayHandle;
  dict: ArrayHandle;
  times: ArrayHandle;
  vars: VarsHandle;
  calls: SeqHandle;
  solved: Map<number, Result>;
  tally: Map<number, number>;
  value: boolean[];
  size: number[];
  total: { calls: number };
  budget: { left: number };
}

const name = (i: number) => `canSplit(${i})`;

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

function rest(ctx: Ctx, i: number): string {
  return i === ctx.s.length ? 'nothing' : `"${ctx.s.slice(i)}"`;
}

function add(ctx: Ctx, counts: Map<number, number>) {
  for (const [i, k] of counts) {
    const now = (ctx.tally.get(i) ?? 0) + k;
    ctx.tally.set(i, now);
    ctx.times.set(i, now < 1e9 ? now : big(now));
    if (now > 1) ctx.times.keep(i, 'bad');
  }
}

function* canSplit(ctx: Ctx, start: number): Generator<Frame, Result, void> {
  const { v, s, words, letters, dict, times, vars, calls } = ctx;
  const n = s.length;
  const known = ctx.solved.get(start);
  if (known) {
    ctx.total.calls += known.size;
    if (known.counts) add(ctx, known.counts);
    vars.set('calls', big(ctx.total.calls));
    if (live(ctx)) {
      times.mark(start, 'bad');
      vars.mark('calls', 'bad');
      yield v.frame(
        11,
        known.size === 1
          ? start === n
            ? `${name(start)} again. It returns true at once, but it is still one more call.`
            : `${name(start)} again. No word matches there, so it makes no further calls, but it checks all ${words.length} words once more.`
          : `${name(start)} again. It was fully explored before (${known.value}), but plain recursion keeps no notes, so its whole subtree of ${big(known.size)} calls runs again.`,
      );
    }
    return known;
  }
  if (calls.length >= DEPTH_LIMIT) ctx.budget.left = -1;
  if (ctx.budget.left <= 0) {
    const quiet = { value: ctx.value[start], size: ctx.size[start], counts: null };
    ctx.total.calls += quiet.size;
    ctx.solved.set(start, quiet);
    return quiet;
  }

  calls.push(name(start));
  ctx.total.calls++;
  add(ctx, new Map([[start, 1]]));
  vars.set('calls', big(ctx.total.calls));
  if (start === n) {
    if (live(ctx)) {
      letters.range(null);
      times.mark(start, 'found');
      yield v.frame(8, `${name(start)}: the words used up the whole string, so this split works. Return true.`);
    }
    calls.pop();
    const done = { value: true, size: 1, counts: new Map([[start, 1]]) };
    ctx.solved.set(start, done);
    return done;
  }

  if (live(ctx)) {
    letters.range(start, n - 1);
    times.pointer('start', start).mark(start, 'active');
    dict.pointer('word', null);
    yield v.frame(10, `${name(start)}: can ${rest(ctx, start)} be split into words? Try every word as the next piece.`);
  }

  let size = 1;
  const counts = new Map<number, number>([[start, 1]]);
  let tracked = true;
  for (let k = 0; k < words.length; k++) {
    const word = words[k];
    if (!s.startsWith(word, start)) {
      if (live(ctx)) {
        letters.range(start, n - 1);
        times.pointer('start', start);
        dict.pointer('word', k).mark(k, 'muted');
        yield v.frame(11, `"${word}" doesn't match at ${start}: the rest starts with "${s.slice(start, start + word.length)}".`);
      }
      continue;
    }
    if (live(ctx)) {
      letters.range(start, n - 1).mark(Array.from({ length: word.length }, (_, j) => start + j), 'found');
      times.pointer('start', start);
      dict.pointer('word', k).mark(k, 'active');
      yield v.frame(11, `"${word}" matches at ${start}. Cut it off and ask ${name(start + word.length)} about the rest.`);
    }
    const sub = yield* canSplit(ctx, start + word.length);
    size += sub.size;
    if (sub.counts && tracked) {
      for (const [i, t] of sub.counts) counts.set(i, (counts.get(i) ?? 0) + t);
    } else {
      tracked = false;
    }
    if (sub.value) {
      if (live(ctx)) {
        letters.range(start, n - 1).mark(Array.from({ length: word.length }, (_, j) => start + j), 'found');
        times.pointer('start', start).mark(start, 'found');
        dict.pointer('word', k).mark(k, 'found');
        yield v.frame(12, `Back in ${name(start)}: "${word}" plus a split of the rest covers ${rest(ctx, start)}. Return true.`);
      }
      calls.pop();
      const yes = { value: true, size, counts: tracked ? counts : null };
      ctx.solved.set(start, yes);
      return yes;
    }
    if (live(ctx)) {
      letters.range(start, n - 1).mark(Array.from({ length: word.length }, (_, j) => start + j), 'bad');
      times.pointer('start', start).mark(start + word.length, 'bad');
      dict.pointer('word', k).mark(k, 'bad');
      yield v.frame(11, `Back in ${name(start)}: ${name(start + word.length)} is false, so "${word}" leads nowhere. Try the next word.`);
    }
  }

  if (live(ctx)) {
    letters.range(start, n - 1);
    times.pointer('start', start).mark(start, 'bad');
    dict.pointer('word', null);
    yield v.frame(15, `No word leads to a full split of ${rest(ctx, start)}, so ${name(start)} is false. Return it to the caller.`);
  }
  calls.pop();
  const no = { value: false, size, counts: tracked ? counts : null };
  ctx.solved.set(start, no);
  return no;
}

const trace: TraceFn<{ s: string; wordDict: string[] }> = function* ({ s, wordDict }, v) {
  const n = s.length;
  const value = new Array<boolean>(n + 1).fill(false);
  const size = new Array<number>(n + 1).fill(1);
  value[n] = true;
  for (let i = n - 1; i >= 0; i--) {
    for (const word of wordDict) {
      if (!s.startsWith(word, i)) continue;
      size[i] += size[i + word.length];
      if (value[i + word.length]) {
        value[i] = true;
        break;
      }
    }
  }

  const letters = v.array('s', s.split(''), { style: 'chars' });
  const dict = v.array('wordDict  (tried in this order)', wordDict);
  const times = v.array('times canSplit(i) ran  (i = where the rest starts)', new Array<null>(n + 1).fill(null));
  const vars = v.vars();
  const calls = v.stack('call stack');
  const ctx: Ctx = {
    v, s, words: wordDict, letters, dict, times, vars, calls, solved: new Map(), tally: new Map(), value, size, total: { calls: 0 }, budget: { left: FRAME_BUDGET },
  };
  vars.set('calls', 0);
  yield v.frame(
    3,
    'canSplit(start) asks whether the letters from start to the end can be split into words. Try every word that matches at start, and recurse on what is left after it.',
  );

  const answer = yield* canSplit(ctx, 0);
  const skipped = ctx.budget.left < 0;
  letters.range(null);
  dict.pointer('word', null);
  times.pointer('start', null);
  vars.set('calls', big(ctx.total.calls)).mark('calls', 'active');
  yield v.frame(
    3,
    `${skipped ? 'The animation skipped the later calls, but the call counter is exact. ' : ''}The answer is ${answer.value}, after ${big(ctx.total.calls)} call${ctx.total.calls === 1 ? '' : 's'} for only ${ctx.solved.size} different starts. On "aaa…ab" (299 a's) with the words a, aa, …, a×10, every way of cutting the a's is tried and fails at the b: about 8.8·10⁸⁹ calls.`,
  );
  return answer.value;
};

export default trace;
