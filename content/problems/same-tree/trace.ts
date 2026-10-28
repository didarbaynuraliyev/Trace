import type { Frame, SeqHandle, TraceFn, TreeHandle, Viz } from '@viz';

type Tree = (number | null)[];
type Spot = { side: 'left' | 'right'; parent: number } | null;

interface Scene {
  v: Viz;
  p: TreeHandle;
  q: TreeHandle;
  calls: SeqHandle;
  shownInsight: boolean;
}

const trace: TraceFn<{ p: Tree; q: Tree }> = function* ({ p, q }, v) {
  const left = v.tree('p', p);
  const right = v.tree('q', q);
  const calls = v.stack('call stack');
  const scene: Scene = { v, p: left, q: right, calls, shownInsight: false };
  yield v.frame(3, 'Walk both trees together: each step compares the two nodes that sit in the same position');
  const same = yield* compare(left.root, right.root, null, scene);
  left.pointer('p', null);
  right.pointer('q', null);
  if (same) {
    left.keep(left.ids, 'found');
    right.keep(right.ids, 'found');
  }
  const line = left.root === null && right.root === null ? 4 : left.root === null || right.root === null ? 7 : 9;
  yield v.frame(
    line,
    same ? 'Every position matched in value and shape: return true' : 'A position differed, so the trees are not identical: return false',
  );
  return same;
};

function* compare(a: string | null, b: string | null, spot: Spot, s: Scene): Generator<Frame, boolean, void> {
  const { v, p, q, calls } = s;
  const name = (tree: TreeHandle, id: string | null) => (id === null ? 'null' : String(tree.value(id)));
  calls.push(`isSameTree(${name(p, a)}, ${name(q, b)})`);
  p.pointer('p', a);
  q.pointer('q', b);
  if (a === null && b === null) {
    settle(true, s);
    yield v.frame(4, spot ? `Neither tree has a ${spot.side} child under ${spot.parent}: the shapes agree here` : 'Both trees are empty, so they are identical');
    calls.pop();
    return true;
  }
  if (a === null || b === null || p.value(a) !== q.value(b)) {
    if (a !== null) p.keep(a, 'bad');
    if (b !== null) q.keep(b, 'bad');
    settle(false, s);
    const insight = !s.shownInsight;
    s.shownInsight = true;
    yield v.frame(7, mismatch(a, b, spot, s), insight ? 'insight' : undefined);
    calls.pop();
    return false;
  }
  const value = p.value(a) as number;
  p.keep(a, 'found').mark(a, 'active');
  q.keep(b, 'found').mark(b, 'active');
  yield v.frame(9, `${spot ? `Both ${spot.side} children under ${spot.parent}` : 'Both roots'} hold ${value}. Next compare their left children`);
  const leftSame = yield* compare(p.left(a), q.left(b), { side: 'left', parent: value }, s);
  focus(a, b, s);
  if (!leftSame) {
    p.keep(subtree(p, p.right(a)), 'muted');
    q.keep(subtree(q, q.right(b)), 'muted');
    settle(false, s);
    yield v.frame(9, `The left sides under ${value} differ, so && stops early and the right sides are never compared`);
    calls.pop();
    return false;
  }
  yield v.frame(9, `The left sides under ${value} match. Now compare the right children`);
  const rightSame = yield* compare(p.right(a), q.right(b), { side: 'right', parent: value }, s);
  focus(a, b, s);
  settle(rightSame, s);
  yield v.frame(
    9,
    rightSame
      ? `Both sides under ${value} match, so these two subtrees are identical`
      : `The right sides under ${value} differ, so these two subtrees are not identical`,
  );
  calls.pop();
  return rightSame;
}

function mismatch(a: string | null, b: string | null, spot: Spot, s: Scene): string {
  const { p, q } = s;
  const at = spot ? `Under ${spot.parent}, ` : '';
  const what = spot ? `a ${spot.side} child` : 'a root';
  if (a === null) return `${at}q has ${what} ${q.value(b!)} but p has none: the shapes differ`;
  if (b === null) return `${at}p has ${what} ${p.value(a)} but q has none: the shapes differ`;
  const pair = spot ? `p's ${spot.side} child is ${p.value(a)} but q's is ${q.value(b)}` : `p's root is ${p.value(a)} but q's is ${q.value(b)}`;
  return `${at}${pair}: the values differ`;
}

function settle(result: boolean, s: Scene) {
  const top = s.calls.pop();
  s.calls.push(`${top} → ${result}`);
  s.calls.mark(s.calls.length - 1, result ? 'found' : 'bad');
}

function focus(a: string, b: string, s: Scene) {
  s.p.pointer('p', a).mark(a, 'active');
  s.q.pointer('q', b).mark(b, 'active');
}

function subtree(tree: TreeHandle, id: string | null): string[] {
  const out: string[] = [];
  const stack = id === null ? [] : [id];
  while (stack.length) {
    const current = stack.pop()!;
    out.push(current);
    for (const child of [tree.left(current), tree.right(current)]) if (child !== null) stack.push(child);
  }
  return out;
}

export default trace;
