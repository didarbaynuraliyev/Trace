import type { TraceFn } from '@viz';

const trace: TraceFn<{ head: number[]; pos: number }> = function* ({ head, pos }, v) {
  const list = v.linked('list');
  const ids = list.chain(head);
  if (pos >= 0 && ids.length) list.setNext(ids[ids.length - 1], ids[pos]);
  const vars = v.vars();
  const seen = v.set('seen  (node #index: value)');
  const index = new Map(ids.map((id, i) => [id, i]));
  const chip = (id: string) => `#${index.get(id)}: ${list.value(id)}`;
  const stored = new Set<string>();

  vars.set('nodes stored', 0);
  yield v.frame(3, 'An empty set of nodes. It stores the nodes themselves, not their values, because two different nodes can hold the same value.');

  let node: string | null = ids[0] ?? null;
  list.pointer('node', node);
  if (node !== null) list.mark(node, 'active');
  yield v.frame(4, node === null ? 'The list is empty, so node starts as null' : 'Start walking at the head');

  let first = true;
  while (node !== null) {
    const value = list.value(node);
    list.mark(node, 'active');
    if (stored.has(node)) {
      list.keep(node, 'found');
      seen.mark(chip(node), 'found');
      vars.mark('nodes stored', 'found');
      yield v.frame(
        6,
        `Node #${index.get(node)} (value ${value}) is already in seen: the walk came back to a node it visited, so the list loops`,
      );
      yield v.frame(7, `Return true, after storing ${stored.size} node${stored.size === 1 ? '' : 's'}. Floyd's two pointers find the same loop with no set at all.`);
      return true;
    }
    yield v.frame(
      6,
      first
        ? `Is node #${index.get(node)} in seen? The set is empty, so no`
        : `Node #${index.get(node)} (value ${value}) is not in seen yet: this is the first visit`,
    );

    stored.add(node);
    seen.add(chip(node)).mark(chip(node), 'active');
    list.keep(node, 'done').mark(node, 'active');
    vars.set('nodes stored', stored.size).mark('nodes stored', 'active');
    yield v.frame(
      9,
      first
        ? 'Remember it, so a later visit can be recognised. The set grows by one node per step.'
        : `Remember node #${index.get(node)}. The set now holds ${stored.size} nodes.`,
    );

    const next = list.next(node);
    node = next;
    list.pointer('node', node);
    if (node !== null) list.mark(node, 'active');
    yield v.frame(10, node === null ? 'node.next is null: the walk falls off the end' : `Move on to the next node, value ${list.value(node)}`);
    first = false;
  }

  yield v.frame(5, 'node is null, so the list has an end');
  vars.mark('nodes stored', 'active');
  yield v.frame(12, `Return false. Every one of the ${stored.size} node${stored.size === 1 ? '' : 's'} sits in the set, which is O(n) extra memory.`);
  return false;
};

export default trace;
