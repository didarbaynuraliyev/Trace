import type { TraceFn } from '@viz';

const trace: TraceFn<{ root: (number | null)[] }> = function* ({ root }, v) {
  const tree = v.tree('tree', root);
  const queue = v.queue('queue');
  const vars = v.vars();
  const level = v.array('level', []);
  const levels = v.map('levels');
  const result: number[][] = [];
  yield v.frame(3, 'levels starts empty. It will receive one list per depth, top to bottom');
  if (tree.root === null) {
    yield v.frame(5, 'The tree is empty, so there are no levels: return an empty list');
    return result;
  }
  const pending: string[] = [tree.root];
  queue.push(tree.value(tree.root));
  tree.mark(tree.root, 'active');
  yield v.frame(8, `The queue starts with the root ${tree.value(tree.root)}, the only node at depth 0`);
  let depth = 0;
  let shownInsight = false;
  while (pending.length) {
    const size = pending.length;
    const values: number[] = [];
    level.setAll([]);
    vars.set('depth', depth).set('size', size).set('i', '-').mark('size', 'active');
    tree.mark([...pending], 'active');
    pending.forEach((_, k) => queue.mark(k, 'active'));
    const insight: boolean = !shownInsight && size > 1;
    shownInsight ||= insight;
    yield v.frame(
      10,
      size === 1
        ? `size = 1: the queue holds a single node, which is all of depth ${depth}`
        : `size = ${size}: right now the queue holds exactly the ${size} nodes of depth ${depth}, nothing more`,
      insight ? 'insight' : undefined,
    );
    for (let i = 0; i < size; i++) {
      const id = pending.shift()!;
      queue.shift();
      const value = tree.value(id) as number;
      values.push(value);
      level.push(value).mark(values.length - 1, 'found');
      vars.set('i', i);
      tree.pointer('node', id).keep(id, 'done').mark(id, 'active');
      const leftId = tree.left(id);
      const rightId = tree.right(id);
      const leaf = leftId === null && rightId === null;
      yield v.frame(
        14,
        `Take ${value} from the front (${i + 1} of ${size}) and add it to this level${leaf ? '. It has no children, so nothing new is queued' : ''}`,
      );
      for (const [child, side, line] of [[leftId, 'left', 16], [rightId, 'right', 19]] as const) {
        if (child === null) continue;
        pending.push(child);
        queue.push(tree.value(child));
        queue.mark(queue.length - 1, 'compare');
        tree.pointer('node', id).mark(child, 'compare');
        yield v.frame(
          line,
          `${value}'s ${side} child ${tree.value(child)} joins the back of the queue. It belongs to depth ${depth + 1}, so this pass won't reach it`,
        );
      }
    }
    tree.pointer('node', null);
    result.push(values);
    levels.set(depth, [...values]).mark(depth, 'found');
    const taken = size === 1 ? `The only node of depth ${depth} is taken` : `All ${size} nodes of depth ${depth} are taken`;
    yield v.frame(22, `${taken}: append [${values.join(', ')}] to levels`);
    depth++;
  }
  yield v.frame(24, `The queue is empty: every level is collected, return ${result.length} list${result.length === 1 ? '' : 's'}`);
  return result;
};

export default trace;
