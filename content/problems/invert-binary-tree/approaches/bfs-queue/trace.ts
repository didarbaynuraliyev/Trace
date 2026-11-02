import type { Frame, TraceFn, TreeHandle } from '@viz';

function levelOrder(tree: TreeHandle): (number | null)[] {
  const out: (number | null)[] = [];
  const q: (string | null)[] = [tree.root];
  while (q.length) {
    const id = q.shift()!;
    out.push(id === null ? null : (tree.value(id) as number));
    if (id !== null) q.push(tree.left(id), tree.right(id));
  }
  while (out.length && out[out.length - 1] === null) out.pop();
  return out;
}

const LIMIT = 1500;

const trace: TraceFn<{ root: (number | null)[] }> = function* ({ root }, v) {
  const tree = v.tree('tree', root);
  const queue = v.queue('queue');
  const vars = v.vars();

  let maxQueue = 0;
  let frames = 0;
  const emit = function* (line: number, note: string): Generator<Frame, void, void> {
    if (frames < LIMIT) {
      frames++;
      yield v.frame(line, note);
    }
  };

  vars.set('max queue width', 0);
  if (tree.root === null) {
    yield* emit(3, 'Check whether root is null');
    yield v.frame(4, 'root is null: return null immediately');
    return [];
  }

  const ids: string[] = [tree.root];
  queue.push(String(tree.value(tree.root))).mark(0, 'active');
  maxQueue = 1;
  vars.set('max queue width', 1);
  yield* emit(7, `Offer root (${tree.value(tree.root)}) to queue for top-down level-by-level inversion`);

  while (ids.length > 0) {
    const node = ids.shift()!;
    queue.shift();
    const val = tree.value(node);
    tree.pointer('node', node).mark(node, 'active');
    yield* emit(9, `Poll ${val} from queue`);

    const left = tree.left(node);
    const right = tree.right(node);
    tree.setLeft(node, right).setRight(node, left).keep(node, 'done').mark(node, 'active');
    yield* emit(12, `Swap children of ${val}: left ↔ right`);

    const newLeft = tree.left(node);
    const newRight = tree.right(node);
    if (newLeft !== null) {
      ids.push(newLeft);
      queue.push(String(tree.value(newLeft))).mark(queue.length - 1, 'active');
    }
    if (newRight !== null) {
      ids.push(newRight);
      queue.push(String(tree.value(newRight))).mark(queue.length - 1, 'active');
    }
    if (ids.length > maxQueue) maxQueue = ids.length;
    vars.set('max queue width', maxQueue).mark('max queue width', 'active');
    if (newLeft !== null || newRight !== null) {
      yield* emit(17, `Enqueue non-null children of ${val} (queue holds ${ids.length})`);
    }
  }

  tree.pointer('node', null).keep([...tree.ids], 'found');
  yield v.frame(20, `Queue empty: return mirrored root (peak queue size ${maxQueue})`);
  return levelOrder(tree);
};

export default trace;
