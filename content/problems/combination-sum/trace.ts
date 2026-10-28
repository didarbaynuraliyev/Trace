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
  explained: boolean;
}

const fmt = (xs: readonly number[]) => `[${xs.join(', ')}]`;

function* show(ctx: Ctx, line: number, note: string, label?: string): Generator<Frame, void, void> {
  if (ctx.frames >= LIMIT) return;
  ctx.frames++;
  yield ctx.v.frame(line, note, label);
}

function focus(ctx: Ctx, remaining: number, start: number) {
  ctx.vars.set('remaining', remaining).set('start', start);
  ctx.arr.range(start, ctx.cand.length - 1);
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
    tree: candidates.length <= 4 && target <= 15 ? v.tree('decision tree  (node = remaining)', [], { mode: 'nary' }) : null,
    found: v.map('result'),
    calls: v.stack('call stack'),
    current: [],
    result: [],
    frames: 0,
    labelled: false,
    explained: false,
  };
  ctx.vars.set('target', target);
  yield* show(ctx, 3, `Find every combination of candidates that sums to ${target}. Each candidate may be used any number of times.`);
  candidates.sort((a, b) => a - b);
  ctx.arr.setAll(candidates);
  yield* show(
    ctx,
    4,
    'Sort first. Then, as soon as one candidate is bigger than what is left, every candidate after it is too, and the loop can stop.',
  );
  const root = ctx.tree ? ctx.tree.add(target) : null;
  if (ctx.tree) ctx.tree.setRoot(root);
  yield* backtrack(ctx, target, 0, root);
  ctx.arr.pointer('i', null).range(null);
  for (let j = 0; j < candidates.length; j++) ctx.arr.keep(j, null);
  const skipped = ctx.frames >= LIMIT ? 'The animation skipped the later steps, which repeat the same pattern. ' : '';
  const summary = ctx.result.length
    ? `${ctx.result.length} combination${ctx.result.length === 1 ? '' : 's'} reach ${target}, each listed once.`
    : `No combination of candidates reaches exactly ${target}, so the answer is empty.`;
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
    const label = ctx.labelled ? undefined : 'insight';
    ctx.labelled = true;
    yield* show(ctx, 11, `remaining = 0: ${current.join(' + ')} = ${ctx.target} exactly. Store a copy of ${fmt(current)}.`, label);
    calls.pop();
    return;
  }

  for (let i = start; i < cand.length; i++) {
    const c = cand[i];
    focus(ctx, remaining, start);
    arr.pointer('i', i);
    if (c > remaining) {
      arr.mark(i, 'bad');
      if (tree && node) tree.keep(tree.addChild(node, remaining - c, String(c)), 'bad');
      const rest = i === cand.length - 1
        ? 'It is the last candidate, so the loop ends.'
        : 'The array is sorted, so every candidate after it is bigger still: break out of the loop.';
      yield* show(ctx, 16, `${c} > remaining ${remaining}: taking it would overshoot. ${rest}`);
      break;
    }

    current.push(c);
    path.push(c);
    arr.mark(i, 'active');
    const child = tree && node ? tree.addChild(node, remaining - c, String(c)) : null;
    if (tree && child) tree.mark(child, 'active');
    const reuse = i === 0
      ? `so ${c} may be picked again.`
      : ctx.explained
        ? `so ${c} may repeat and smaller candidates are off limits.`
        : `so ${c} may be picked again but smaller candidates may not. Combinations are built in sorted order, so none is found twice.`;
    if (i > 0) ctx.explained = true;
    yield* show(ctx, 18, `Take ${c}: remaining ${remaining} → ${remaining - c}. The next call starts at i = ${i}, ${reuse}`);
    yield* backtrack(ctx, remaining - c, i, child);

    current.pop();
    path.pop();
    focus(ctx, remaining, start);
    arr.pointer('i', i).mark(i, 'active');
    if (tree && node) tree.mark(node, 'active');
    const next = i === cand.length - 1
      ? `Remove ${c}. It was the last candidate, so this call is finished.`
      : `Remove ${c} and try the next candidate, ${cand[i + 1]}.`;
    yield* show(ctx, 20, `Everything that continues ${fmt([...current, c])} is explored. ${next}`);
  }
  calls.pop();
}

export default trace;
