import type { Frame, SeqHandle, TraceFn, TreeHandle, VarsHandle, Viz } from '@viz';

interface Scene {
  v: Viz;
  tree: TreeHandle;
  heights: TreeHandle;
  calls: SeqHandle;
  vars: VarsHandle;
  memo: Map<string, number>;
  best: number;
  bestPath: string[];
  shownBase: boolean;
  shownInsight: boolean;
}

const trace: TraceFn<{ root: (number | null)[] }> = function* ({ root }, v) {
  const tree = v.tree('tree', root);
  const heights = v.tree('height of each subtree', root.map((x) => (x === null ? null : '·')));
  const calls = v.stack('call stack');
  const vars = v.vars();
  const scene: Scene = {
    v, tree, heights, calls, vars, memo: new Map(), best: 0, bestPath: [], shownBase: false, shownInsight: false,
  };
  vars.set('best', 0).set('left', '?').set('right', '?');
  yield v.frame(5, 'best starts at 0. Every node will offer the longest path that bends at it');
  yield* height(tree.root, 'The tree', scene);
  tree.keep(scene.bestPath, 'found');
  vars.mark('best', 'found');
  const values = scene.bestPath.map((id) => tree.value(id)).join(' → ');
  yield v.frame(
    7,
    scene.best ? `Return best = ${scene.best}: the path ${values} has ${edges(scene.best)}` : 'Return best = 0: a single node has no edges',
  );
  return scene.best;
};

function* height(id: string | null, where: string, s: Scene): Generator<Frame, number, void> {
  const { v, tree, heights, calls, vars } = s;
  if (id === null) {
    if (!s.shownBase) {
      s.shownBase = true;
      calls.push('height(null) → 0');
      calls.mark(calls.length - 1, 'found');
      yield v.frame(12, `${where} is empty, and an empty subtree has height 0: the base case`);
      calls.pop();
    }
    return 0;
  }
  const value = tree.value(id);
  const leftId = tree.left(id);
  const rightId = tree.right(id);
  const leaf = leftId === null && rightId === null;
  calls.push(`height(${value})`);
  vars.set('left', '?').set('right', '?');
  focus(s, id);
  yield v.frame(
    14,
    leaf
      ? `height(${value}): ${value} is a leaf, so both of its sides have height 0`
      : leftId === null
        ? `height(${value}): ${value} has no left child, so its left height is 0`
        : `height(${value}): first measure the left subtree under ${tree.value(leftId)}`,
  );
  const left = yield* height(leftId, `${value}'s left child`, s);
  vars.set('left', left);
  if (!leaf) {
    focus(s, id);
    vars.mark('left', 'found');
    yield v.frame(
      15,
      rightId === null
        ? `Left side of ${value} is ${left} tall; ${value} has no right child, so its right height is 0`
        : `Left side of ${value} is ${left} tall; now measure the right subtree under ${tree.value(rightId)}`,
    );
  }
  const right = yield* height(rightId, `${value}'s right child`, s);
  vars.set('left', left).set('right', right);
  if (!leaf) yield* offerPath(id, left, right, s);
  const result = 1 + Math.max(left, right);
  s.memo.set(id, result);
  focus(s, id);
  tree.keep(id, 'done');
  heights.setValue(id, result).keep(id, 'done').mark(id, 'found');
  calls.pop();
  calls.push(`height(${value}) → ${result}`);
  calls.mark(calls.length - 1, 'found');
  yield v.frame(
    17,
    leaf
      ? `A path through ${value} alone has 0 edges. Report height 1 to the parent`
      : `Report height 1 + max(${left}, ${right}) = ${result} so the parent can extend a path through ${value}`,
  );
  calls.pop();
  tree.pointer('node', null);
  return result;
}

function* offerPath(id: string, left: number, right: number, s: Scene): Generator<Frame, void, void> {
  const { v, tree, vars } = s;
  const value = tree.value(id);
  const leftArm = arm(tree.left(id), s);
  const rightArm = arm(tree.right(id), s);
  const path = [...leftArm.reverse(), id, ...rightArm];
  const candidate = left + right;
  focus(s, id);
  tree.mark([...leftArm, ...rightArm], 'compare');
  const better = candidate > s.best;
  if (better) {
    s.best = candidate;
    s.bestPath = path;
    vars.set('best', candidate).mark('best', 'found');
  }
  const insight = !s.shownInsight && left > 0 && right > 0;
  s.shownInsight ||= insight;
  const route = path.map((n) => tree.value(n)).join(' → ');
  yield v.frame(
    16,
    better
      ? `Longest path bending at ${value}: ${left} + ${right} = ${edges(candidate)} (${route}), a new best`
      : `Longest path bending at ${value}: ${left} + ${right} = ${edges(candidate)}, not more than best = ${s.best}`,
    insight ? 'insight' : undefined,
  );
}

function arm(start: string | null, s: Scene): string[] {
  const out: string[] = [];
  let id = start;
  while (id !== null) {
    out.push(id);
    const l = s.tree.left(id);
    const r = s.tree.right(id);
    const hl = l === null ? 0 : (s.memo.get(l) ?? 0);
    const hr = r === null ? 0 : (s.memo.get(r) ?? 0);
    id = hl >= hr ? l : r;
  }
  return out;
}

function focus(s: Scene, id: string) {
  s.tree.pointer('node', id).mark(id, 'active');
  s.heights.mark(id, 'active');
}

function edges(n: number): string {
  return `${n} edge${n === 1 ? '' : 's'}`;
}

export default trace;
