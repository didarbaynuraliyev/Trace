import type { ArrayHandle, Frame, MapHandle, SeqHandle, TraceFn, TreeHandle, VarsHandle, Viz } from '@viz';

const LIMIT = 1500;

interface Ctx {
  v: Viz;
  cand: number[];
  target: number;
  arr: ArrayHandle;
  vars: VarsHandle;
  path: ArrayHandle;
  tree: TreeHandle | null;
  found: MapHandle;
  calls: SeqHandle;
  current: number[];
  result: number[][];
  frames: number;
  labelled: boolean;
}

const fmt = (xs: readonly number[]) => `[${xs.join(', ')}]`;

function* show(ctx: Ctx, line: number, note: string, label?: string): Generator<Frame, void, void> {
  if (ctx.frames >= LIMIT) return;
  ctx.frames++;
  yield ctx.v.frame(line, note, label);
}

function focus(ctx: Ctx, remaining: number, start: number) {
  ctx.vars.set('remaining', remaining).set('start', start);
  if (start < ctx.cand.length) ctx.arr.range(start, ctx.cand.length - 1);
  else ctx.arr.range(null);
  for (let j = 0; j < ctx.cand.length; j++) ctx.arr.keep(j, j < start ? 'muted' : null);
}

const trace: TraceFn<{ candidates: number[]; target: number }> = function* ({ candidates, target }, v) {
  const ctx: Ctx = {
    v,
    cand: candidates,
    target,
    arr: v.array('candidates', candidates),
    vars: v.vars(),
    path: v.array('path', []),
    tree: candidates.length <= 5 && target <= 10 ? v.tree('decision tree  (node = remaining)', [], { mode: 'nary' }) : null,
    found: v.map('result'),
    calls: v.stack('call stack'),
    current: [],
    result: [],
    frames: 0,
    labelled: false,
  };
  ctx.vars.set('target', target);
  yield* show(ctx, 3, `Find every combination that sums to ${target}, using each position at most once and listing each combination once.`);
  candidates.sort((a, b) => a - b);
  ctx.arr.setAll(candidates);
  yield* show(
    ctx,
    4,
    'Sort first. Equal values become neighbours, which makes repeats easy to spot, and the loop can stop at the first value that is too big.',
  );
  const root = ctx.tree ? ctx.tree.add(target) : null;
  if (ctx.tree) ctx.tree.setRoot(root);
  yield* backtrack(ctx, target, 0, root);
  ctx.arr.pointer('i', null).range(null);
  for (let j = 0; j < candidates.length; j++) ctx.arr.keep(j, null);
  const skipped = ctx.frames >= LIMIT ? 'The animation skipped the later steps, which repeat the same pattern. ' : '';
  const summary = ctx.result.length
    ? `${ctx.result.length} distinct combination${ctx.result.length === 1 ? '' : 's'} reach ${target}.`
    : `No combination reaches exactly ${target}, so the answer is empty.`;
  yield v.frame(6, skipped + summary);
  return ctx.result;
};

function* backtrack(ctx: Ctx, remaining: number, start: number, node: string | null): Generator<Frame, void, void> {
  const { cand, arr, path, tree, calls, current } = ctx;
  calls.push(`backtrack(remaining=${remaining}, start=${start})`);
  focus(ctx, remaining, start);
  if (remaining === 0) {
    ctx.result.push([...current]);
    const k = ctx.result.length - 1;
    ctx.found.set(k, [...current]).mark(k, 'found');
    if (tree && node) tree.keep(node, 'found');
    arr.pointer('i', null);
    ctx.vars.mark('remaining', 'found');
    yield* show(ctx, 11, `remaining = 0: ${current.join(' + ')} = ${ctx.target} exactly. Store a copy of ${fmt(current)}.`);
    calls.pop();
    return;
  }

  for (let i = start; i < cand.length; i++) {
    const c = cand[i];
    focus(ctx, remaining, start);
    arr.pointer('i', i);
    if (i > start && c === cand[i - 1]) {
      arr.mark(i, 'bad').mark(i - 1, 'compare');
      if (tree && node) tree.keep(tree.addChild(node, remaining - c, String(c)), 'bad');
      const label = ctx.labelled ? undefined : 'insight';
      ctx.labelled = true;
      yield* show(
        ctx,
        16,
        `candidates[${i}] = ${c} equals the ${c} this call already tried as element #${current.length + 1} of the path. It would only rebuild the same combinations, so skip it.`,
        label,
      );
      continue;
    }
    if (c > remaining) {
      arr.mark(i, 'bad');
      if (tree && node) tree.keep(tree.addChild(node, remaining - c, String(c)), 'bad');
      const rest = i === cand.length - 1
        ? 'It is the last candidate, so the loop ends.'
        : 'The array is sorted, so every candidate after it is at least as big: break out of the loop.';
      yield* show(ctx, 19, `${c} > remaining ${remaining}: taking it would overshoot. ${rest}`);
      break;
    }

    current.push(c);
    path.push(c);
    arr.mark(i, 'active');
    const child = tree && node ? tree.addChild(node, remaining - c, String(c)) : null;
    if (tree && child) tree.mark(child, 'active');
    const same = i === start && i > 0 && cand[i - 1] === c
      ? ` It equals the value before it, but that one is already in the path, so this is a second copy, not a repeat branch.`
      : '';
    yield* show(
      ctx,
      21,
      `Take candidates[${i}] = ${c}: remaining ${remaining} → ${remaining - c}. Recurse from i + 1 = ${i + 1}, since each position is used once.${same}`,
    );
    yield* backtrack(ctx, remaining - c, i + 1, child);

    current.pop();
    path.pop();
    focus(ctx, remaining, start);
    arr.pointer('i', i).mark(i, 'active');
    if (tree && node) tree.mark(node, 'active');
    yield* show(ctx, 23, `Everything that continues ${fmt([...current, c])} is explored. Remove ${c} and move to the next position.`);
  }
  calls.pop();
}

export default trace;
