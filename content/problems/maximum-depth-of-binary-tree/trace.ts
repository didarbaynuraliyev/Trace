import type { Frame, SeqHandle, TraceFn, TreeHandle, VarsHandle, Viz } from '@viz';

interface Scene {
  v: Viz;
  tree: TreeHandle;
  depths: TreeHandle;
  calls: SeqHandle;
  locals: VarsHandle;
  memo: Map<string, number>;
  shownBase: boolean;
  shownInsight: boolean;
}

const trace: TraceFn<{ root: (number | null)[] }> = function* ({ root }, v) {
  const tree = v.tree('tree', root);
  const depths = v.tree('depth of each subtree', root.map((x) => (x === null ? null : '·')));
  const calls = v.stack('call stack');
  const locals = v.vars('current call');
  const scene: Scene = { v, tree, depths, calls, locals, memo: new Map(), shownBase: false, shownInsight: false };
  yield v.frame(
    3,
    tree.root === null
      ? 'The tree has no nodes at all'
      : 'A node cannot know its depth alone: it asks both children and builds on their answers',
  );
  const answer = yield* depth(tree.root, 'The whole tree', scene);
  const path = deepestPath(scene);
  tree.keep(path, 'found');
  depths.keep(path, 'found');
  const values = path.map((id) => tree.value(id)).join(' → ');
  yield v.frame(8, answer ? `Return ${answer}: the path ${values} has ${answer} nodes` : 'Return 0: an empty tree has depth 0');
  return answer;
};

function* depth(id: string | null, where: string, s: Scene): Generator<Frame, number, void> {
  const { v, tree, depths, calls, locals } = s;
  if (id === null) {
    if (!s.shownBase) {
      s.shownBase = true;
      calls.push('maxDepth(null) → 0');
      calls.mark(calls.length - 1, 'found');
      yield v.frame(4, `${where} is empty, and an empty subtree has depth 0: the base case`);
      calls.pop();
    }
    return 0;
  }
  const value = tree.value(id);
  const leftId = tree.left(id);
  const rightId = tree.right(id);
  calls.push(`maxDepth(${value})`);
  locals.set('left', '?').set('right', '?');
  tree.pointer('root', id).mark(id, 'active');
  depths.mark(id, 'active');
  yield v.frame(
    6,
    leftId === null
      ? `maxDepth(${value}): first the left side, but ${value} has no left child`
      : `maxDepth(${value}): first ask the left child ${tree.value(leftId)} how deep its subtree is`,
  );
  const left = yield* depth(leftId, `${value}'s left child`, s);
  locals.set('left', left).set('right', '?').mark('left', 'found');
  tree.pointer('root', id).mark(id, 'active');
  depths.mark(id, 'active');
  yield v.frame(
    7,
    rightId === null
      ? `Left side of ${value} is ${left} deep; ${value} has no right child, so that side is 0`
      : `Left side of ${value} is ${left} deep; now ask the right child ${tree.value(rightId)}`,
  );
  const right = yield* depth(rightId, `${value}'s right child`, s);
  const result = 1 + Math.max(left, right);
  s.memo.set(id, result);
  locals.set('left', left).set('right', right).mark('right', 'found');
  tree.pointer('root', id).keep(id, 'done').mark(id, 'active');
  depths.setValue(id, result).keep(id, 'done').mark(id, 'found');
  calls.pop();
  calls.push(`maxDepth(${value}) → ${result}`);
  calls.mark(calls.length - 1, 'found');
  const insight = !s.shownInsight && result > 1;
  s.shownInsight ||= insight;
  const why = result === 1 ? `${value} is a leaf, so it counts only itself` : `${value} itself plus its deeper side`;
  yield v.frame(8, `1 + max(${left}, ${right}) = ${result}: ${why}`, insight ? 'insight' : undefined);
  calls.pop();
  tree.pointer('root', null);
  return result;
}

function deepestPath(s: Scene): string[] {
  const { tree, memo } = s;
  const path: string[] = [];
  let id = tree.root;
  while (id !== null) {
    path.push(id);
    const l = tree.left(id);
    const r = tree.right(id);
    const dl = l === null ? 0 : (memo.get(l) ?? 0);
    const dr = r === null ? 0 : (memo.get(r) ?? 0);
    id = dl >= dr ? l : r;
  }
  return path;
}

export default trace;
