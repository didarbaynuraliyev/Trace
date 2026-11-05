import type { ArrayHandle, Frame, SeqHandle, SetHandle, TraceFn, TreeHandle, VarsHandle, Viz } from '@viz';

const LIMIT = 1500;
const WORK_LIMIT = 100_000;
const SUPERSCRIPT = '⁰¹²³⁴⁵⁶⁷⁸⁹';

interface Ctx {
  v: Viz;
  cand: number[];
  target: number;
  arr: ArrayHandle;
  vars: VarsHandle;
  path: ArrayHandle;
  tree: TreeHandle | null;
  seenSet: SetHandle;
  stack: SeqHandle;
  current: number[];
  picked: number[];
  seen: Map<string, number[]>;
  firstPicks: Map<string, string>;
  calls: number;
  aborted: boolean;
  hits: number;
  duplicates: number;
  frames: number;
  shownDuplicate: boolean;
  shownRepeat: boolean;
}

const fmt = (xs: readonly number[]) => `[${xs.join(', ')}]`;
const plural = (count: number, word: string) => `${count.toLocaleString('en-US')} ${word}${count === 1 ? '' : 's'}`;
const positions = (xs: readonly number[]) => xs.join(', ');

function big(x: number): string {
  if (x < 1e6) return Math.round(x).toLocaleString('en-US');
  const exponent = Math.floor(Math.log10(x));
  const mantissa = (x / 10 ** exponent).toFixed(1);
  return `${mantissa}·10${String(exponent).split('').map((d) => SUPERSCRIPT[Number(d)]).join('')}`;
}

function totals(cand: number[], target: number): { calls: number; hits: number } {
  const memo = new Map<number, { calls: number; hits: number }>();
  const count = (remaining: number, start: number): { calls: number; hits: number } => {
    if (remaining === 0) return { calls: 1, hits: 1 };
    const key = remaining * (cand.length + 1) + start;
    const known = memo.get(key);
    if (known) return known;
    const total = { calls: 1, hits: 0 };
    for (let i = start; i < cand.length && cand[i] <= remaining; i++) {
      const sub = count(remaining - cand[i], i + 1);
      total.calls += sub.calls;
      total.hits += sub.hits;
    }
    memo.set(key, total);
    return total;
  };
  return count(target, 0);
}

function distinct(cand: number[], target: number): number[][] {
  const out: number[][] = [];
  const path: number[] = [];
  const walk = (remaining: number, start: number) => {
    if (remaining === 0) {
      out.push([...path]);
      return;
    }
    for (let i = start; i < cand.length && cand[i] <= remaining; i++) {
      if (i > start && cand[i] === cand[i - 1]) continue;
      path.push(cand[i]);
      walk(remaining - cand[i], i + 1);
      path.pop();
    }
  };
  walk(target, 0);
  return out;
}

function* show(ctx: Ctx, line: number, note: string): Generator<Frame, void, void> {
  if (ctx.frames >= LIMIT) return;
  ctx.frames++;
  yield ctx.v.frame(line, note);
}

function countCalls(cand: number[], remaining: number, start: number, budget: number): number {
  let calls = 1;
  if (remaining === 0) return calls;
  for (let i = start; i < cand.length; i++) {
    if (cand[i] > remaining) break;
    calls += countCalls(cand, remaining - cand[i], i + 1, budget - calls);
    if (calls > budget) return calls;
  }
  return calls;
}

function focus(ctx: Ctx, remaining: number, start: number) {
  ctx.vars.set('remaining', remaining).set('start', start);
  if (start < ctx.cand.length) ctx.arr.range(start, ctx.cand.length - 1);
  else ctx.arr.range(null);
  for (let j = 0; j < ctx.cand.length; j++) ctx.arr.keep(j, j < start ? 'muted' : null);
}

function counters(ctx: Ctx) {
  ctx.vars.set('calls', ctx.calls).set('hits', ctx.hits).set('duplicates thrown away', ctx.duplicates);
}

const trace: TraceFn<{ candidates: number[]; target: number }> = function* ({ candidates, target }, v) {
  const sorted = [...candidates].sort((a, b) => a - b);
  const small = countCalls(sorted, target, 0, 40) <= 30;
  const ctx: Ctx = {
    v,
    cand: candidates,
    target,
    arr: v.array('candidates', candidates),
    vars: v.vars(),
    path: v.array('path', []),
    tree: small ? v.tree('call tree  (node = remaining)', [], { mode: 'nary' }) : null,
    seenSet: v.set('seen  (the answer)'),
    stack: v.stack('call stack'),
    current: [],
    picked: [],
    seen: new Map(),
    firstPicks: new Map(),
    calls: 0,
    aborted: false,
    hits: 0,
    duplicates: 0,
    frames: 0,
    shownDuplicate: false,
    shownRepeat: false,
  };
  ctx.vars.set('remaining', target).set('start', 0);
  counters(ctx);
  candidates.sort((a, b) => a - b);
  ctx.arr.setAll(candidates);
  yield* show(
    ctx,
    3,
    'Sort, so the loop can break at the first value that is too big. There is no rule against equal values in the same slot, so repeats will be caught afterwards by a set.',
  );
  yield* show(ctx, 4, 'seen collects every combination that hits the target. Adding a list that is already in it changes nothing.');
  const root = ctx.tree ? ctx.tree.add(target) : null;
  if (ctx.tree) ctx.tree.setRoot(root);
  yield* backtrack(ctx, target, 0, root);

  ctx.arr.pointer('i', null).range(null);
  for (let j = 0; j < candidates.length; j++) ctx.arr.keep(j, null);
  ctx.vars.set('remaining', target).set('start', 0).mark('duplicates thrown away', ctx.duplicates ? 'bad' : 'done');
  if (ctx.aborted) {
    const all = totals(candidates, target);
    const answer = distinct(candidates, target);
    ctx.path.setAll([]);
    ctx.vars.set('calls', `${ctx.calls.toLocaleString('en-US')} of ${big(all.calls)}`).mark('calls', 'bad');
    yield v.frame(
      6,
      `The animation stopped after ${ctx.calls.toLocaleString('en-US')} calls. Without the skip this search makes ${all.calls >= 1e6 ? 'about ' : ''}${big(all.calls)} calls and hits the target ${big(all.hits)} times, only to keep ${plural(answer.length, 'distinct combination')}${all.calls >= 1e9 ? ', which is why the judge times it out' : ''}. The answer below is ${answer.length === 1 ? 'that combination' : `those ${answer.length}`}.`,
    );
    return answer;
  }
  const skipped = ctx.frames >= LIMIT ? 'The animation skipped the later steps, which repeat the same pattern. ' : '';
  const result = [...ctx.seen.values()];
  const summary = !result.length
    ? `No combination reaches exactly ${target}, so the answer is empty.`
    : ctx.duplicates
      ? `${plural(ctx.calls, 'call')} reached the target ${plural(ctx.hits, 'time')}, but only ${plural(result.length, 'distinct combination')} ${result.length === 1 ? 'exists' : 'exist'}: ${ctx.duplicates.toLocaleString('en-US')} ${ctx.duplicates === 1 ? 'hit was' : 'hits were'} the same values taken from other positions and thrown away.`
      : `${plural(ctx.calls, 'call')} and every hit was new, because no value repeats where it matters here.`;
  yield v.frame(6, skipped + summary);
  return result;
};

function* backtrack(ctx: Ctx, remaining: number, start: number, node: string | null): Generator<Frame, void, void> {
  const { cand, arr, path, tree, stack, current, picked } = ctx;
  if (ctx.calls >= WORK_LIMIT) {
    ctx.aborted = true;
    return;
  }
  ctx.calls++;
  counters(ctx);
  stack.push(`backtrack(remaining=${remaining}, start=${start})`);
  focus(ctx, remaining, start);

  if (remaining === 0) {
    ctx.hits++;
    counters(ctx);
    const key = fmt(current);
    arr.pointer('i', null);
    arr.mark(picked, 'compare');
    if (ctx.seen.has(key)) {
      ctx.duplicates++;
      counters(ctx);
      ctx.vars.mark('duplicates thrown away', 'bad');
      ctx.seenSet.mark(key, 'bad');
      if (tree && node) tree.keep(node, 'bad');
      const note = ctx.shownDuplicate
        ? `${key} again, from positions ${positions(picked)}. seen already has it: thrown away.`
        : `${key} again, this time from positions ${positions(picked)} instead of ${ctx.firstPicks.get(key)}. Same values, so seen.add changes nothing: the whole branch that built it was wasted.`;
      ctx.shownDuplicate = true;
      yield* show(ctx, 11, note);
    } else {
      ctx.seen.set(key, [...current]);
      ctx.firstPicks.set(key, positions(picked));
      ctx.seenSet.add(key).mark(key, 'found');
      ctx.vars.mark('hits', 'found');
      if (tree && node) tree.keep(node, 'found');
      yield* show(ctx, 11, `remaining = 0: ${current.join(' + ')} = ${ctx.target}, from positions ${positions(picked)}. ${key} is new, so seen keeps it.`);
    }
    stack.pop();
    return;
  }

  for (let i = start; i < cand.length; i++) {
    const c = cand[i];
    focus(ctx, remaining, start);
    arr.pointer('i', i);
    if (c > remaining) {
      arr.mark(i, 'bad');
      const rest = i === cand.length - 1
        ? 'It is the last candidate, so the loop ends.'
        : 'Everything after it is at least as big: break.';
      yield* show(ctx, 16, `${c} > remaining ${remaining}. ${rest}`);
      break;
    }

    const repeat = i > start && c === cand[i - 1];
    current.push(c);
    picked.push(i);
    path.push(c);
    arr.mark(i, repeat ? 'bad' : 'active');
    if (repeat) arr.mark(i - 1, 'compare');
    const child = tree && node ? tree.addChild(node, remaining - c, String(c)) : null;
    if (tree && child) tree.mark(child, 'active');
    const note = !repeat
      ? `Take candidates[${i}] = ${c}: remaining ${remaining} → ${remaining - c}. Recurse from i + 1 = ${i + 1}.`
      : ctx.shownRepeat
        ? `Take candidates[${i}] = ${c}, a value this slot already tried: a repeat branch.`
        : `Take candidates[${i}] = ${c}, the same value this call just finished with candidates[${i - 1}]. Nothing stops it, so the same combinations are about to be built again.`;
    if (repeat) ctx.shownRepeat = true;
    yield* show(ctx, 18, note);
    yield* backtrack(ctx, remaining - c, i + 1, child);
    if (ctx.aborted) return;

    current.pop();
    picked.pop();
    path.pop();
    focus(ctx, remaining, start);
    arr.pointer('i', i).mark(i, 'active');
    if (tree && node) tree.mark(node, 'active');
    yield* show(ctx, 20, `Remove ${c}: path = ${fmt(current)}. Move on to the next position.`);
  }
  stack.pop();
}

export default trace;
