import type { ArrayHandle, Frame, SeqHandle, TraceFn, VarsHandle, Viz } from '@viz';

const FRAME_BUDGET = 1500;
const DEPTH_LIMIT = 1000;
const SUPERSCRIPT = '⁰¹²³⁴⁵⁶⁷⁸⁹';

interface Ctx {
  v: Viz;
  s: string;
  words: string[];
  letters: ArrayHandle;
  dict: ArrayHandle;
  memo: ArrayHandle;
  vars: VarsHandle;
  calls: SeqHandle;
  known: (boolean | null)[];
  total: { calls: number; hits: number; checks: number; depth: number };
  budget: { left: number };
}

const name = (i: number) => `canSplit(${i})`;
const flag = (b: boolean) => (b ? 'T' : 'F');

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

function store(ctx: Ctx, start: number, value: boolean) {
  ctx.known[start] = value;
  ctx.memo.set(start, flag(value)).keep(start, value ? 'found' : 'bad');
}

function finish(ctx: Ctx, top: number): boolean {
  const { s, words, known, total } = ctx;
  const n = s.length;
  const base = ctx.calls.length;
  const stack: { start: number; k: number }[] = [];
  let ret = false;
  const call = (start: number): boolean => {
    total.calls++;
    total.depth = Math.max(total.depth, base + stack.length + 1);
    if (start === n) {
      ret = true;
      return false;
    }
    const memo = known[start];
    if (memo !== null) {
      total.hits++;
      ret = memo;
      return false;
    }
    stack.push({ start, k: 0 });
    return true;
  };
  if (!call(top)) return ret;
  let returning = false;
  while (stack.length > 0) {
    const f = stack[stack.length - 1];
    if (returning) {
      if (ret) {
        store(ctx, f.start, true);
        stack.pop();
        continue;
      }
      f.k++;
      returning = false;
    }
    while (f.k < words.length) {
      total.checks++;
      if (s.startsWith(words[f.k], f.start)) break;
      f.k++;
    }
    if (f.k < words.length) {
      if (!call(f.start + words[f.k].length)) returning = true;
      continue;
    }
    store(ctx, f.start, false);
    ret = false;
    stack.pop();
    returning = true;
  }
  return ret;
}

function* canSplit(ctx: Ctx, start: number): Generator<Frame, boolean, void> {
  const { v, s, words, letters, dict, memo, vars, calls, known } = ctx;
  const n = s.length;
  if (calls.length >= DEPTH_LIMIT) ctx.budget.left = -1;
  if (ctx.budget.left <= 0) return finish(ctx, start);

  ctx.total.calls++;
  vars.set('calls', ctx.total.calls);
  calls.push(name(start));
  ctx.total.depth = Math.max(ctx.total.depth, calls.length);
  if (start === n) {
    if (live(ctx)) {
      letters.range(null);
      yield v.frame(8, `${name(start)}: the words used up the whole string, so this split works. Return true.`);
    }
    calls.pop();
    return true;
  }
  const saved = known[start];
  if (saved !== null) {
    ctx.total.hits++;
    if (live(ctx)) {
      letters.range(start, n - 1);
      memo.mark(start, 'active');
      vars.set('memo hits', ctx.total.hits).mark('memo hits', 'found');
      yield v.frame(
        11,
        `${name(start)} was already explored: memo[${start}] = ${flag(saved)}. Return it at once instead of trying every word again.`,
      );
    }
    calls.pop();
    return saved;
  }

  if (live(ctx)) {
    letters.range(start, n - 1);
    memo.pointer('start', start).mark(start, 'active');
    dict.pointer('word', null);
    yield v.frame(13, `memo[${start}] is empty, so explore ${name(start)}: can ${rest(ctx, start)} be split into words? Try every word as the next piece.`);
  }

  for (let k = 0; k < words.length; k++) {
    const word = words[k];
    ctx.total.checks++;
    vars.set('word checks', ctx.total.checks);
    if (!s.startsWith(word, start)) {
      if (live(ctx)) {
        letters.range(start, n - 1);
        memo.pointer('start', start);
        dict.pointer('word', k).mark(k, 'muted');
        yield v.frame(14, `"${word}" doesn't match at ${start}: the rest starts with "${s.slice(start, start + word.length)}".`);
      }
      continue;
    }
    if (live(ctx)) {
      letters.range(start, n - 1).mark(Array.from({ length: word.length }, (_, j) => start + j), 'found');
      memo.pointer('start', start);
      dict.pointer('word', k).mark(k, 'active');
      yield v.frame(14, `"${word}" matches at ${start}. Cut it off and ask ${name(start + word.length)} about the rest.`);
    }
    const ok = yield* canSplit(ctx, start + word.length);
    if (ok) {
      store(ctx, start, true);
      if (live(ctx)) {
        letters.range(start, n - 1).mark(Array.from({ length: word.length }, (_, j) => start + j), 'found');
        memo.pointer('start', start).mark(start, 'active');
        dict.pointer('word', k).mark(k, 'found');
        yield v.frame(15, `Back in ${name(start)}: "${word}" plus a split of the rest covers ${rest(ctx, start)}. memo[${start}] = T, return true.`);
      }
      memo.pointer('start', null);
      calls.pop();
      return true;
    }
    if (live(ctx)) {
      letters.range(start, n - 1).mark(Array.from({ length: word.length }, (_, j) => start + j), 'bad');
      memo.pointer('start', start).mark(start + word.length, 'bad');
      dict.pointer('word', k).mark(k, 'bad');
      yield v.frame(14, `Back in ${name(start)}: ${name(start + word.length)} is false, so "${word}" leads nowhere. Try the next word.`);
    }
  }

  store(ctx, start, false);
  if (live(ctx)) {
    letters.range(start, n - 1);
    memo.pointer('start', start).mark(start, 'active');
    dict.pointer('word', null);
    yield v.frame(19, `No word leads to a full split of ${rest(ctx, start)}. memo[${start}] = F, so every later ${name(start)} is a single lookup.`);
  }
  memo.pointer('start', null);
  calls.pop();
  return false;
}

function plainCalls(s: string, words: string[]): number {
  const n = s.length;
  const value = new Array<boolean>(n + 1).fill(false);
  const size = new Array<number>(n + 1).fill(1);
  value[n] = true;
  for (let i = n - 1; i >= 0; i--) {
    for (const word of words) {
      if (!s.startsWith(word, i)) continue;
      size[i] += size[i + word.length];
      if (value[i + word.length]) {
        value[i] = true;
        break;
      }
    }
  }
  return size[0];
}

const trace: TraceFn<{ s: string; wordDict: string[] }> = function* ({ s, wordDict }, v) {
  const n = s.length;
  const letters = v.array('s', s.split(''), { style: 'chars' });
  const dict = v.array('wordDict  (tried in this order)', wordDict);
  const known = new Array<boolean | null>(n).fill(null);
  const memo = v.array('memo[i]  (canSplit(i) once known; empty = not yet)', known);
  const vars = v.vars();
  const calls = v.stack('call stack');
  const ctx: Ctx = {
    v, s, words: wordDict, letters, dict, memo, vars, calls, known, total: { calls: 0, hits: 0, checks: 0, depth: 0 }, budget: { left: FRAME_BUDGET },
  };
  vars.set('calls', 0).set('memo hits', 0).set('word checks', 0);
  yield v.frame(
    3,
    'Same search as plain recursion: try every word that matches at start and recurse on the rest. But each answer is written into memo, a Boolean per start that stays null until it is known.',
  );

  const answer = yield* canSplit(ctx, 0);
  const skipped = ctx.budget.left < 0;
  letters.range(null);
  dict.pointer('word', null);
  vars.set('calls', ctx.total.calls).set('memo hits', ctx.total.hits).set('word checks', ctx.total.checks).mark('word checks', 'active');
  yield v.frame(
    3,
    `${skipped ? 'The animation skipped the later calls, but the counters are exact. ' : ''}The answer is ${answer}, after ${big(ctx.total.calls)} call${ctx.total.calls === 1 ? '' : 's'} (plain recursion: ${big(plainCalls(s, wordDict))}). Every start was explored once, but each one checks all ${wordDict.length} words: up to 300 · 1000 at the limits, where the table only tries the at most 20 word lengths.`,
  );
  return answer;
};

export default trace;
