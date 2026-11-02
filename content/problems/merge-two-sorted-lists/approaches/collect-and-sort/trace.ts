import type { LinkedHandle, TraceFn } from '@viz';

function build(list: LinkedHandle, values: number[], row: number): string[] {
  const ids = values.map((value, i) => list.add(value, { row, col: i }));
  ids.forEach((id, i) => list.setNext(id, ids[i + 1] ?? null));
  return ids;
}

const trace: TraceFn<{ list1: number[]; list2: number[] }> = function* ({ list1, list2 }, v) {
  const list = v.linked('list1 (top), list2 (middle), relinked (bottom)');
  const ids1 = build(list, list1, 0);
  const ids2 = build(list, list2, 1);
  const arr = v.array('nodes', [] as number[]);
  const vars = v.vars();

  const nodeIds: string[] = [];
  vars.set('nodes stored', 0);
  yield v.frame(3, 'Create an ArrayList to dump every node from both lists');

  let curr: string | null = ids1[0] ?? null;
  list.pointer('curr', curr);
  while (curr !== null) {
    const val = list.value(curr) as number;
    nodeIds.push(curr);
    arr.push(val).mark(nodeIds.length - 1, 'active');
    list.mark(curr, 'active');
    vars.set('nodes stored', nodeIds.length).mark('nodes stored', 'active');
    yield v.frame(5, `Collect ${val} from list1 (${nodeIds.length} stored)`);
    curr = list.next(curr);
    list.pointer('curr', curr);
  }

  curr = ids2[0] ?? null;
  list.pointer('curr', curr);
  while (curr !== null) {
    const val = list.value(curr) as number;
    nodeIds.push(curr);
    arr.push(val).mark(nodeIds.length - 1, 'active');
    list.mark(curr, 'active');
    vars.set('nodes stored', nodeIds.length).mark('nodes stored', 'active');
    yield v.frame(8, `Collect ${val} from list2 (${nodeIds.length} stored)`);
    curr = list.next(curr);
    list.pointer('curr', curr);
  }
  list.pointer('curr', null);

  if (nodeIds.length === 0) {
    yield v.frame(10, 'nodes is empty: both inputs were null');
    yield v.frame(11, 'Return null');
    return [];
  }

  nodeIds.sort((a, b) => (list.value(a) as number) - (list.value(b) as number));
  const sortedVals = nodeIds.map((id) => list.value(id) as number);
  arr.setAll(sortedVals);
  for (let i = 0; i < sortedVals.length; i++) arr.mark(i, 'bad');
  vars.mark('nodes stored', 'bad');
  yield v.frame(
    13,
    `Sort all ${nodeIds.length} nodes by value (TimSort binary insertion on ≤ 32 items; O(N log N) in general, ignoring that both inputs were already sorted)`,
  );

  for (let i = 0; i < nodeIds.length - 1; i++) {
    arr.pointer('i', i).mark(i, 'active').mark(i + 1, 'compare');
    list.move(nodeIds[i], { row: 2, col: i }).setNext(nodeIds[i], nodeIds[i + 1]).mark(nodeIds[i], 'active').keep(nodeIds[i], 'done');
    yield v.frame(15, `nodes[${i}].next = nodes[${i + 1}]: link ${sortedVals[i]} → ${sortedVals[i + 1]}`);
  }

  const lastIdx = nodeIds.length - 1;
  arr.pointer('i', lastIdx).mark(lastIdx, 'active');
  list.move(nodeIds[lastIdx], { row: 2, col: lastIdx }).setNext(nodeIds[lastIdx], null).mark(nodeIds[lastIdx], 'active').keep(nodeIds[lastIdx], 'done');
  yield v.frame(17, `Set tail next to null on ${sortedVals[lastIdx]} so no old link dangles`);

  arr.pointer('i', null);
  nodeIds.forEach((id) => list.keep(id, 'found'));
  yield v.frame(18, `Return nodes[0]: ${sortedVals.join(' → ')}`);
  return sortedVals;
};

export default trace;
