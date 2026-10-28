import type { Frame, TraceFn, TreeHandle, Viz } from '@viz';

const trace: TraceFn<{ root: (number | null)[] }> = function* ({ root }, v) {
  const tree = v.tree('tree', root);
  const calls = v.stack('call stack');
  const state = { labelled: false };
  yield v.frame(2, root.length ? 'Invert every subtree first, then swap the two halves at each node' : 'An empty tree is already its own mirror');
  const top = yield* invert(tree.root, tree, calls, v, state);
  if (top) tree.keep(top, 'found');
  yield v.frame(10, 'Every node has swapped its children: the tree is mirrored');
  return levelOrder(tree);
};

function* invert(
  id: string | null,
  tree: TreeHandle,
  calls: ReturnType<Viz['stack']>,
  v: Viz,
  state: { labelled: boolean },
): Generator<Frame, string | null, void> {
  if (id === null) return null;
  const value = tree.value(id);
  calls.push(`invert(${value})`);
  tree.pointer('root', id).mark(id, 'active');
  yield v.frame(6, `invert(${value}): first mirror its left subtree`);
  const left = yield* invert(tree.left(id), tree, calls, v, state);
  tree.pointer('root', id);
  yield v.frame(7, `Back at ${value}: now mirror its right subtree`);
  const right = yield* invert(tree.right(id), tree, calls, v, state);
  tree.pointer('root', id).setLeft(id, right).setRight(id, left).keep(id, 'done').mark(id, 'active');
  const insight = !state.labelled && (left !== null || right !== null);
  state.labelled ||= insight;
  yield v.frame(8, `Both halves of ${value} are mirrored, so swap them`, insight ? 'insight' : undefined);
  calls.pop();
  yield v.frame(10, `Return ${value} to its parent`);
  return id;
}

function levelOrder(tree: TreeHandle): (number | null)[] {
  const out: (number | null)[] = [];
  const queue: (string | null)[] = [tree.root];
  while (queue.length) {
    const id = queue.shift()!;
    out.push(id === null ? null : (tree.value(id) as number));
    if (id !== null) queue.push(tree.left(id), tree.right(id));
  }
  while (out.length && out[out.length - 1] === null) out.pop();
  return out;
}

export default trace;
