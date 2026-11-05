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
  stack: SeqHandle;
  current: number[];
  result: number[][];
  calls: number;
  dead: number;
  frames: number;
  shownDead: boolean;
  shownBlind: boolean;
}

const fmt = (xs: readonly number[]) => `[${xs.join(', ')}]`;
const plural = (count: number, word: string) => `${count.toLocaleString('en-US')} ${word}${count === 1 ? '' : 's'}`;

function* show(ctx: Ctx, line: number, note: string): Generator<Frame, void, void> {
  if (ctx.frames >= LIMIT) return;
  ctx.frames++;
  yield ctx.v.frame(line, note);
}

function countCalls(cand: number[], remaining: number, start: number, budget: number): number {
  let calls = 1;
  if (remaining <= 0) return calls;
  for (let i = start; i < cand.length; i++) {
    calls += countCalls(cand, remaining - cand[i], i, budget - calls);
    if (calls > budget) return calls;
  }
  return calls;
}

function focus(ctx: Ctx, remaining: number, start: number) {
  ctx.vars.set('remaining', remaining).set('start', start);
  ctx.arr.range(start, ctx.cand.length - 1);
  for (let j = 0; j < ctx.cand.length; j++) ctx.arr.keep(j, j < start ? 'muted' : null);
}

const trace: TraceFn<{ candidates: number[]; target: number }> = function* ({ candidates, target }, v) {
  const small = countCalls(candidates, target, 0, 50) <= 40;
  const ctx: Ctx = {
    v,
    cand: candidates,
    target,
    arr: v.array('candidates', candidates),
    vars: v.vars(),
    path: v.array('path', []),
    tree: small ? v.tree('call tree  (node = remaining)', [], { mode: 'nary' }) : null,
    found: v.map('result'),
    stack: v.stack('call stack'),
    current: [],
    result: [],
    calls: 0,
    dead: 0,
    frames: 0,
    shownDead: false,
    shownBlind: false,
  };
  ctx.vars.set('remaining', target).set('start', 0).set('calls', 0).set('dead calls', 0);
  yield* show(
    ctx,
    4,
    `Same canonical order as the best approach (each call starts at its own index, so no combination repeats), but the candidates stay unsorted and nothing checks a candidate before recursing.`,
  );
  const root = ctx.tree ? ctx.tree.add(target) : null;
  if (ctx.tree) ctx.tree.setRoot(root);
  yield* backtrack(ctx, target, 0, root);

  ctx.arr.pointer('i', null).range(null);
  for (let j = 0; j < candidates.length; j++) ctx.arr.keep(j, null);
  ctx.vars.set('remaining', target).mark('dead calls', ctx.dead ? 'bad' : 'done');
  const skipped = ctx.frames >= LIMIT ? 'The animation skipped the later steps, which repeat the same pattern. ' : '';
  const found = ctx.result.length
    ? `${plural(ctx.result.length, 'combination')} found`
    : `No combination reaches ${target}`;
  const waste = ctx.dead
    ? `, and ${ctx.dead.toLocaleString('en-US')} of them only discovered that the last pick overshot. Sorted with an early break, none of those calls would be made.`
    : '. No pick overshot this time, so this input happens to cost nothing extra.';
  yield v.frame(5, `${skipped}${found} with ${plural(ctx.calls, 'call')}${waste}`);
  return ctx.result;
};

function* backtrack(ctx: Ctx, remaining: number, start: number, node: string | null): Generator<Frame, void, void> {
  const { cand, arr, path, tree, stack, current } = ctx;
  ctx.calls++;
  ctx.vars.set('calls', ctx.calls);
  stack.push(`backtrack(remaining=${remaining}, start=${start})`);
  focus(ctx, remaining, start);

  if (remaining < 0) {
    ctx.dead++;
    ctx.vars.set('dead calls', ctx.dead).mark('dead calls', 'bad').mark('remaining', 'bad');
    arr.pointer('i', null);
    if (tree && node) tree.keep(node, 'bad');
    const last = current[current.length - 1];
    const note = ctx.shownDead
      ? `remaining = ${remaining} < 0: another dead call. Return.`
      : `remaining = ${remaining} < 0: adding ${last} overshot the target. The call is only made to find that out, and then returns at once. A sorted loop would have broken off before calling.`;
    ctx.shownDead = true;
    yield* show(ctx, 10, note);
    stack.pop();
    return;
  }

  if (remaining === 0) {
    ctx.result.push([...current]);
    const k = ctx.result.length - 1;
    ctx.found.set(k, [...current]).mark(k, 'found');
    if (tree && node) tree.keep(node, 'found');
    arr.pointer('i', null);
    ctx.vars.mark('remaining', 'found');
    yield* show(ctx, 13, `remaining = 0: ${current.join(' + ')} = ${ctx.target}. Store a copy of ${fmt(current)}.`);
    stack.pop();
    return;
  }

  for (let i = start; i < cand.length; i++) {
    const c = cand[i];
    current.push(c);
    path.push(c);
    focus(ctx, remaining, start);
    arr.pointer('i', i).mark(i, c > remaining ? 'bad' : 'active');
    const child = tree && node ? tree.addChild(node, remaining - c, String(c)) : null;
    if (tree && child) tree.mark(child, 'active');
    let note = ctx.calls === 1 && i === start
      ? `Take ${c}: remaining ${remaining} → ${remaining - c}. The next call starts at i = ${i}, so ${c} may be picked again.`
      : `Take ${c}: remaining ${remaining} → ${remaining - c}.`;
    if (c > remaining) {
      note = ctx.shownBlind
        ? `Take ${c} although only ${remaining} is left: recurse anyway.`
        : `Take ${c} although only ${remaining} is left. Without sorting, the loop can't tell that ${c} won't fit, so it recurses and lets the next call find out.`;
      ctx.shownBlind = true;
    }
    yield* show(ctx, 17, note);
    yield* backtrack(ctx, remaining - c, i, child);

    current.pop();
    path.pop();
    focus(ctx, remaining, start);
    arr.pointer('i', i).mark(i, 'active');
    if (tree && node) tree.mark(node, 'active');
    const next = i === cand.length - 1 ? 'It was the last candidate, so this call returns.' : `Try the next candidate, ${cand[i + 1]}.`;
    yield* show(ctx, 19, `Remove ${c}: path = ${fmt(current)}. ${next}`);
  }
  stack.pop();
}

export default trace;
