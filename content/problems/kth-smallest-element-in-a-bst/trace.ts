import type { TraceFn } from '@viz';

function ordinal(n: number): string {
  const tail = n % 100;
  if (tail >= 11 && tail <= 13) return `${n}th`;
  return `${n}${['th', 'st', 'nd', 'rd'][n % 10] ?? 'th'}`;
}

const trace: TraceFn<{ root: (number | null)[]; k: number }> = function* ({ root, k }, v) {
  const tree = v.tree('BST', root);
  const stack = v.stack('stack');
  const sorted = v.array('popped so far (sorted)', []);
  const vars = v.vars();
  const ids: string[] = [];
  let node = tree.root;
  let count = 0;
  vars.set('k', k).set('count', count);
  tree.pointer('node', node);
  if (node !== null) tree.mark(node, 'active');
  yield v.frame(4, `Start at the root. Values come out of an in-order walk in increasing order, so count them until the ${ordinal(k)} one.`);

  while (node !== null || ids.length) {
    while (node !== null) {
      ids.push(node);
      const value = tree.value(node);
      stack.push(value).mark(stack.length - 1, 'active');
      tree.keep(node, 'compare').mark(node, 'active');
      const next = tree.left(node);
      yield v.frame(
        8,
        next !== null
          ? `Push ${value} and step left: everything smaller than ${value} is down there and has to come out first`
          : `Push ${value}. It has no left child, so nothing smaller than ${value} is still unvisited.`,
      );
      node = next;
      tree.pointer('node', node);
    }

    node = ids.pop()!;
    stack.pop();
    count++;
    const value = tree.value(node) as number;
    sorted.push(value);
    vars.set('count', count);
    tree.pointer('node', node).keep(node, 'done').mark(node, 'active');
    sorted.mark(sorted.length - 1, 'active');
    yield v.frame(
      12,
      `Pop ${value}: nothing smaller is left unvisited, so it is the ${ordinal(count)} smallest value`,
      count === 2 ? 'insight' : undefined,
    );

    if (count === k) {
      tree.keep(node, 'found');
      sorted.keep(sorted.length - 1, 'found');
      vars.mark('count', 'found');
      yield v.frame(14, `count = k = ${k}, so ${value} is the answer. The rest of the tree is never visited.`);
      return value;
    }

    node = tree.right(node);
    tree.pointer('node', node);
    if (node !== null) {
      tree.mark(node, 'active');
      yield v.frame(16, `Not yet (${count} < ${k}). Go to ${value}'s right subtree: its values are next, before every ancestor still on the stack.`);
    } else {
      if (ids.length) stack.mark(stack.length - 1, 'compare');
      yield v.frame(
        16,
        ids.length
          ? `Not yet (${count} < ${k}). ${value} has no right child, so the next smallest is the top of the stack, ${tree.value(ids[ids.length - 1])}.`
          : `Not yet (${count} < ${k}), and nothing is left to visit`,
      );
    }
  }

  yield v.frame(18, 'The tree has fewer than k nodes');
  return -1;
};

export default trace;
