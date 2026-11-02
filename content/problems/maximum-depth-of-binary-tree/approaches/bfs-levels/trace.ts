import type { Frame, TraceFn } from '@viz';

const LIMIT = 1500;

const trace: TraceFn<{ root: (number | null)[] }> = function* ({ root }, v) {
  const tree = v.tree('tree', root);
  const queue = v.queue('queue');
  const vars = v.vars();

  let frames = 0;
  const emit = function* (line: number, note: string): Generator<Frame, void, void> {
    if (frames < LIMIT) {
      frames++;
      yield v.frame(line, note);
    }
  };

  vars.set('depth', 0).set('max queue width', 0);
  if (tree.root === null) {
    yield* emit(3, 'Check whether root is null');
    yield v.frame(4, 'root is null: an empty tree has depth 0');
    return 0;
  }

  const ids: string[] = [tree.root];
  queue.push(String(tree.value(tree.root))).mark(0, 'active');
  let depth = 0;
  let maxWidth = 1;
  vars.set('max queue width', 1);
  yield* emit(7, `Enqueue root (${tree.value(tree.root)}); each full wave drained from the queue increments depth`);

  while (ids.length > 0) {
    const size = ids.length;
    if (size > maxWidth) maxWidth = size;
    vars.set('level size', size).set('max queue width', maxWidth);
    yield* emit(10, `Begin level ${depth + 1}: drain size = ${size} node${size === 1 ? '' : 's'}`);

    for (let i = 0; i < size; i++) {
      const node = ids.shift()!;
      queue.shift();
      tree.pointer('node', node).mark(node, 'active').keep(node, 'done');
      const l = tree.left(node);
      const r = tree.right(node);
      if (l !== null) {
        ids.push(l);
        queue.push(String(tree.value(l)));
      }
      if (r !== null) {
        ids.push(r);
        queue.push(String(tree.value(r)));
      }
      if (ids.length > maxWidth) maxWidth = ids.length;
      vars.set('max queue width', maxWidth);
      yield* emit(12, `Poll ${tree.value(node)} and enqueue its children`);
    }

    depth++;
    vars.set('depth', depth).mark('depth', 'found');
    yield* emit(19, `Finished level ${depth}: depth = ${depth}`);
  }

  tree.pointer('node', null);
  yield v.frame(21, `Queue empty: return depth = ${depth} (queue peaked at ${maxWidth} nodes)`);
  return depth;
};

export default trace;
