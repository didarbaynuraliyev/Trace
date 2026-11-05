import type { ArrayHandle, Frame, MapHandle, SeqHandle, SetHandle, TraceFn, TreeHandle, VarsHandle, Viz } from '@viz';

const LIMIT = 1500;
const WORK_LIMIT = 100_000;

interface Ctx {
  v: Viz;
  cand: number[];
  target: number;
  arr: ArrayHandle;
  vars: VarsHandle;
  path: ArrayHandle;
  tree: TreeHandle | null;
  seenSet: SetHandle;
  found: MapHandle;
  stack: SeqHandle;
  current: number[];
  seen: Set<string>;
  result: number[][];
  calls: number;
  aborted: boolean;
  sequences: number;
  duplicates: number;
  frames: number;
  shownSkip: boolean;
  shownOrder: boolean;
  shownDuplicate: boolean;
}

const fmt = (xs: readonly number[]) => `[${xs.join(', ')}]`;
const plural = (count: number, word: string) => `${count.toLocaleString('en-US')} ${word}${count === 1 ? '' : 's'}`;

function* show(ctx: Ctx, line: number, note: string): Generator<Frame, void, void> {
  if (ctx.frames >= LIMIT) return;
  ctx.frames++;
  yield ctx.v.frame(line, note);
}

function countCalls(cand: number[], remaining: number, budget: number): number {
  let calls = 1;
  if (remaining === 0) return calls;
  for (const c of cand) {
    if (c > remaining) continue;
    calls += countCalls(cand, remaining - c, budget - calls);
    if (calls > budget) return calls;
  }
  return calls;
}

function totals(cand: number[], target: number): { calls: number; sequences: number } {
  const calls = new Array<number>(target + 1).fill(0);
  const sequences = new Array<number>(target + 1).fill(0);
  calls[0] = 1;
  sequences[0] = 1;
  for (let r = 1; r <= target; r++) {
    calls[r] = 1;
    for (const c of cand) {
      if (c > r) continue;
      calls[r] += calls[r - c];
      sequences[r] += sequences[r - c];
    }
  }
  return { calls: calls[target], sequences: sequences[target] };
}

function sortedSearch(cand: number[], target: number): number[][] {
  const sorted = [...cand].sort((a, b) => a - b);
  const out: number[][] = [];
  const path: number[] = [];
  const walk = (remaining: number, start: number) => {
    if (remaining === 0) {
      out.push([...path]);
      return;
    }
    for (let i = start; i < sorted.length && sorted[i] <= remaining; i++) {
      path.push(sorted[i]);
      walk(remaining - sorted[i], i);
      path.pop();
    }
  };
  walk(target, 0);
  return out;
}

function counters(ctx: Ctx) {
  ctx.vars.set('calls', ctx.calls).set('sequences found', ctx.sequences).set('duplicates thrown away', ctx.duplicates);
}

const trace: TraceFn<{ candidates: number[]; target: number }> = function* ({ candidates, target }, v) {
  const small = countCalls(candidates, target, 40) <= 30;
  const ctx: Ctx = {
    v,
    cand: candidates,
    target,
    arr: v.array('candidates', candidates),
    vars: v.vars(),
    path: v.array('path', []),
    tree: small ? v.tree('search tree  (node = remaining)', [], { mode: 'nary' }) : null,
    seenSet: v.set('seen  (sorted copies)'),
    found: v.map('result'),
    stack: v.stack('call stack'),
    current: [],
    seen: new Set(),
    result: [],
    calls: 0,
    aborted: false,
    sequences: 0,
    duplicates: 0,
    frames: 0,
    shownSkip: false,
    shownOrder: false,
    shownDuplicate: false,
  };
  ctx.vars.set('remaining', target);
  counters(ctx);
  yield* show(
    ctx,
    4,
    `No sorting and no start index: every call may pick any candidate. Each ordering of a combination is reached separately, so a set of sorted copies has to weed out the repeats.`,
  );
  const root = ctx.tree ? ctx.tree.add(target) : null;
  if (ctx.tree) ctx.tree.setRoot(root);
  yield* search(ctx, target, root);

  ctx.arr.pointer('candidate', null);
  if (ctx.aborted) {
    const all = totals(candidates, target);
    const answer = sortedSearch(candidates, target);
    ctx.path.setAll([]);
    ctx.vars.set('remaining', target).set('calls', `${ctx.calls.toLocaleString('en-US')} of ${all.calls.toLocaleString('en-US')}`).mark('calls', 'bad');
    yield v.frame(
      5,
      `The animation stopped after ${ctx.calls.toLocaleString('en-US')} calls. Trying every order, this search makes ${plural(all.calls, 'call')} and finds ${plural(all.sequences, 'ordered sequence')}, only to keep ${plural(answer.length, 'combination')}. The answer below is those combinations.`,
    );
    return answer;
  }
  ctx.vars.set('remaining', target).mark('duplicates thrown away', ctx.duplicates ? 'bad' : 'done');
  const skipped = ctx.frames >= LIMIT ? 'The animation skipped the later steps, which repeat the same pattern. ' : '';
  const summary = !ctx.result.length
    ? `${plural(ctx.calls, 'call')} and nothing reaches exactly ${target}, so the answer is empty.`
    : ctx.duplicates
      ? `${plural(ctx.calls, 'call')} found ${plural(ctx.sequences, 'ordered sequence')} that reach ${target}, but only ${plural(ctx.result.length, 'combination')}: ${ctx.duplicates.toLocaleString('en-US')} ${ctx.duplicates === 1 ? 'was a repeat' : 'were repeats'} in another order, built and then thrown away.`
      : `${plural(ctx.calls, 'call')} found ${plural(ctx.result.length, 'combination')}, none reachable in a second order here, so nothing had to be thrown away.`;
  yield v.frame(5, skipped + summary);
  return ctx.result;
};

function* search(ctx: Ctx, remaining: number, node: string | null): Generator<Frame, void, void> {
  const { cand, arr, path, tree, stack, current } = ctx;
  if (ctx.calls >= WORK_LIMIT) {
    ctx.aborted = true;
    return;
  }
  ctx.calls++;
  stack.push(`search(remaining=${remaining}, ${fmt(current)})`);
  ctx.vars.set('remaining', remaining);
  counters(ctx);

  if (remaining === 0) {
    ctx.sequences++;
    const combination = [...current].sort((a, b) => a - b);
    const key = fmt(combination);
    counters(ctx);
    arr.pointer('candidate', null);
    if (ctx.seen.has(key)) {
      ctx.duplicates++;
      counters(ctx);
      ctx.vars.mark('duplicates thrown away', 'bad');
      ctx.seenSet.mark(key, 'bad');
      if (tree && node) tree.keep(node, 'bad');
      const note = ctx.shownDuplicate
        ? `${key === fmt(current) ? fmt(current) : `${fmt(current)} sorts to ${key}, which`} is already in seen. Thrown away.`
        : `${fmt(current)} reaches ${ctx.target} too, but sorted it is ${key}, which is already in seen. The same combination was built again in a different order, and all that work is thrown away.`;
      ctx.shownDuplicate = true;
      yield* show(ctx, 12, note);
    } else {
      ctx.seen.add(key);
      ctx.result.push(combination);
      ctx.seenSet.add(key).mark(key, 'found');
      const k = ctx.result.length - 1;
      ctx.found.set(k, combination).mark(k, 'found');
      ctx.vars.mark('sequences found', 'found');
      if (tree && node) tree.keep(node, 'found');
      const sorted = key === fmt(current) ? `It is already sorted` : `Sorted it is ${key}`;
      yield* show(ctx, 13, `${fmt(current)} sums to ${ctx.target}. ${sorted}, which is new: add it to seen and to the result.`);
    }
    stack.pop();
    return;
  }

  for (let j = 0; j < cand.length; j++) {
    const c = cand[j];
    ctx.vars.set('remaining', remaining);
    arr.pointer('candidate', j);
    if (tree && node) tree.mark(node, 'active');
    if (c > remaining) {
      arr.mark(j, 'bad');
      const note = ctx.shownSkip
        ? `${c} > remaining ${remaining}: skip it.`
        : `${c} > remaining ${remaining}: skip it. The array isn't sorted, so the loop can't stop here and must look at every candidate.`;
      ctx.shownSkip = true;
      yield* show(ctx, 19, note);
      continue;
    }

    current.push(c);
    path.push(c);
    arr.mark(j, 'active');
    const child = tree && node ? tree.addChild(node, remaining - c, String(c)) : null;
    if (tree && child) tree.mark(child, 'active');
    const smaller = current.length > 1 && c < current[current.length - 2];
    let note = `Take ${c}: remaining ${remaining} → ${remaining - c}.`;
    if (smaller && !ctx.shownOrder) {
      note += ` ${c} is smaller than the ${current[current.length - 2]} before it. Nothing stops a pick from going back to an earlier candidate, so this order is explored too.`;
      ctx.shownOrder = true;
    }
    yield* show(ctx, 21, note);
    yield* search(ctx, remaining - c, child);
    if (ctx.aborted) return;

    current.pop();
    path.pop();
    ctx.vars.set('remaining', remaining);
    arr.pointer('candidate', j).mark(j, 'active');
    if (tree && node) tree.mark(node, 'active');
    const next = j === cand.length - 1 ? 'It was the last candidate, so this call returns.' : 'Try the next candidate.';
    yield* show(ctx, 23, `Remove ${c}: path = ${fmt(current)}. ${next}`);
  }
  stack.pop();
}

export default trace;
