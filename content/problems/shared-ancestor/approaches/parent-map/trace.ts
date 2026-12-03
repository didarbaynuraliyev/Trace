import type { TraceFn } from '@viz';

const trace: TraceFn<{ root: (number | null)[]; p: number; q: number }> = function* ({ root, p, q }, v) {
  const tree = v.tree('tree', root);
  const queue = v.queue('queue');
  const vars = v.vars();
  const parents = v.map('parent  (child → parent)');
  const ancestors = v.set("ancestorsOfP  (p and everything above it)");
  const find = (value: number) => tree.ids.find((id) => tree.value(id) === value)!;
  const pId = find(p);
  const qId = find(q);
  tree.pointer('p', pId).pointer('q', qId).keep([pId, qId], 'compare');
  vars.set('p', p).set('q', q).set('map entries', 1);

  const rootId = tree.root!;
  const parentOf = new Map<string, string | null>([[rootId, null]]);
  parents.set(tree.value(rootId), null).mark(tree.value(rootId), 'found');
  const pending: string[] = [rootId];
  queue.push(tree.value(rootId));
  yield v.frame(17, 'Nodes have no link to their parent, so record one for every node the walk reaches. The root has no parent');

  while (!parentOf.has(pId) || !parentOf.has(qId)) {
    const id = pending.shift()!;
    queue.shift();
    const value = tree.value(id) as number;
    tree.pointer('node', id).mark(id, 'active').keep(id, 'done');
    yield v.frame(20, `Take ${value} from the queue: p or q still has no parent link`);
    for (const [child, line] of [[tree.left(id), 22], [tree.right(id), 26]] as const) {
      if (child === null) continue;
      parentOf.set(child, id);
      pending.push(child);
      queue.push(tree.value(child));
      parents.set(tree.value(child), value).mark(tree.value(child), 'found');
      tree.mark(child, 'compare');
      vars.set('map entries', parentOf.size).mark('map entries', 'bad');
      yield v.frame(line, `Remember parent(${tree.value(child)}) = ${value}`);
    }
  }
  tree.pointer('node', null);
  yield v.frame(
    19,
    `Both ${p} and ${q} have a parent link now, so the walk can stop. It stored ${parentOf.size} links, one per node reached`,
  );

  const chain: string[] = [];
  for (let id: string | null = pId; id !== null; id = parentOf.get(id)!) {
    chain.push(id);
    ancestors.add(tree.value(id)).mark(tree.value(id), 'active');
    tree.pointer('node', id).mark(id, 'active');
    yield v.frame(6, `${tree.value(id)} is ${id === pId ? 'p itself' : 'above p'}: add it to the set`);
  }

  let meet = qId;
  tree.pointer('node', meet);
  yield v.frame(8, `Now climb from q = ${q} until the climb reaches a node in the set`);
  while (!ancestors.has(tree.value(meet))) {
    tree.mark(meet, 'active');
    yield v.frame(9, `${tree.value(meet)} is not above p, keep climbing`);
    meet = parentOf.get(meet)!;
    tree.pointer('node', meet).mark(meet, 'active');
    yield v.frame(10, `Move up to ${tree.value(meet)}`);
  }
  const answer = tree.value(meet) as number;
  tree.keep(meet, 'found').mark(meet, 'found');
  ancestors.mark(answer, 'found');
  vars.set('answer', answer).mark('answer', 'found');
  yield v.frame(
    12,
    `${answer} is in the set: the first node above q that is also above p. Correct, but it needed ${parentOf.size} map entries and a set of ${chain.length}`,
  );
  return answer;
};

export default trace;
