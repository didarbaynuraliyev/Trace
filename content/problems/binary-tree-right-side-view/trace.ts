import type { SeqHandle, TraceFn } from '@viz';

const plural = (n: number, word: string) => `${n} ${word}${n === 1 ? '' : 's'}`;

function shadeNextLevel(queue: SeqHandle, remaining: number) {
  for (let k = remaining; k < queue.length; k++) queue.mark(k, 'muted');
}

const trace: TraceFn<{ root: (number | null)[] }> = function* ({ root }, v) {
  const tree = v.tree('tree', root);
  const queue = v.queue('queue');
  const vars = v.vars();
  const view = v.array('view', []);
  const result: number[] = [];
  yield v.frame(3, 'The view collects one value per level, from the top down');
  if (tree.root === null) {
    yield v.frame(5, 'The tree is empty, so there is nothing to see: return an empty list');
    return result;
  }

  const edge = new Set<string>();
  for (let id: string | null = tree.root; id !== null; id = tree.right(id)) edge.add(id);
  const pending: string[] = [tree.root];
  queue.push(tree.value(tree.root));
  tree.mark(tree.root, 'active');
  yield v.frame(8, 'Walk the tree one level at a time. The queue starts with the root, which is level 0 on its own.');

  let level = 0;
  let labelled = false;
  while (pending.length) {
    const size = pending.length;
    vars.set('level', level).set('size', size).set('i', '-');
    tree.mark(pending, 'compare');
    yield v.frame(
      10,
      `The queue now holds exactly level ${level}: ${plural(size, 'node')}. Only the last one polled can be seen from the right.`,
    );
    for (let i = 0; i < size; i++) {
      const id = pending.shift()!;
      queue.shift();
      const value = tree.value(id) as number;
      vars.set('i', i);
      tree.pointer('node', id);
      if (i === size - 1) {
        result.push(value);
        view.push(value).mark(result.length - 1, 'found');
        tree.keep(id, 'found').mark(id, 'active');
        const insight: boolean = !labelled && !edge.has(id);
        labelled ||= insight;
        shadeNextLevel(queue, 0);
        yield v.frame(
          14,
          insight
            ? `${value} is not on the right edge, yet it is the last node of level ${level}: nothing further right reaches this depth, so it is visible`
            : `i = size - 1, so ${value} is the last node of level ${level}: nothing stands to its right, so it is visible`,
          insight ? 'insight' : undefined,
        );
      } else {
        tree.keep(id, 'done').mark(id, 'active');
        shadeNextLevel(queue, size - i - 1);
        yield v.frame(
          12,
          size - i - 1 === 1
            ? `${value} is not the last node of level ${level}: the node after it in the queue stands further right and hides it`
            : `${value} is not the last node of level ${level}: the ${size - i - 1} nodes after it in the queue stand further right and hide it`,
        );
      }
      const kids = [tree.left(id), tree.right(id)].filter((c): c is string => c !== null);
      if (kids.length) {
        for (const kid of kids) {
          pending.push(kid);
          queue.push(tree.value(kid));
        }
        tree.mark(kids, 'compare');
        shadeNextLevel(queue, size - i - 1);
        yield v.frame(
          tree.right(id) !== null ? 20 : 17,
          kids.length === 1
            ? `Queue ${tree.value(kids[0])}, the only child of ${value}, for level ${level + 1}`
            : `Queue ${tree.value(kids[0])} then ${tree.value(kids[1])} for level ${level + 1}. Left goes before right, so each level ends with its rightmost node.`,
        );
      }
    }
    level++;
  }

  tree.pointer('node', null);
  vars.set('i', '-');
  yield v.frame(24, `Every level gave its last node, top to bottom: [${result.join(', ')}]`);
  return result;
};

export default trace;
