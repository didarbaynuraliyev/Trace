import type { TraceFn } from '@viz';

const trace: TraceFn<{ head: number[]; n: number }> = function* ({ head, n }, v) {
  const list = v.linked('list (unlinked node drops below)');
  const ids = head.map((value, i) => list.add(value, { row: 0, col: i }));
  ids.forEach((id, i) => list.setNext(id, ids[i + 1] ?? null));
  const arr = v.array('nodes', [] as number[]);
  const vars = v.vars();
  const show = (id: string | null) => (id === null ? 'null' : String(list.value(id)));

  vars.set('n', n).set('nodes stored', 0);
  yield v.frame(3, 'Create an ArrayList to collect all node references so we can index from the end');

  let curr: string | null = ids[0] ?? null;
  list.pointer('curr', curr);
  while (curr !== null) {
    const val = list.value(curr) as number;
    arr.push(val).mark(arr.values.length - 1, 'active');
    list.mark(curr, 'active');
    vars.set('nodes stored', arr.values.length).mark('nodes stored', 'active');
    yield v.frame(5, `Store ${val} at nodes[${arr.values.length - 1}]`);
    curr = list.next(curr);
    list.pointer('curr', curr);
  }
  list.pointer('curr', null);

  const idx = ids.length - n;
  arr.pointer('idx', idx).mark(idx, 'bad');
  list.mark(ids[idx], 'bad');
  vars.set('idx', idx).mark('idx', 'active');
  yield v.frame(7, `Target index is nodes.size() − n = ${ids.length} − ${n} = ${idx} (value ${show(ids[idx])})`);

  let newHead: string | null = ids[0] ?? null;
  if (idx === 0) {
    newHead = list.next(ids[0]);
    list.move(ids[0], { row: 1, col: 0 }).keep(ids[0], 'bad');
    yield v.frame(9, `idx == 0 removes the head itself: return head.next (${show(newHead)})`);
  } else {
    const prev = ids[idx - 1];
    const after = list.next(ids[idx]);
    arr.pointer('idx-1', idx - 1).mark(idx - 1, 'active');
    list.setNext(prev, after).move(ids[idx], { row: 1, col: idx }).keep(ids[idx], 'bad').mark(prev, 'active');
    yield v.frame(11, `nodes[${idx - 1}].next = nodes[${idx}].next: ${show(prev)} skips ${show(ids[idx])} → ${show(after)}`);
  }

  arr.pointer('idx', null).pointer('idx-1', null);
  const result: number[] = [];
  for (let id = newHead; id !== null; id = list.next(id)) {
    result.push(list.value(id) as number);
    list.keep(id, 'found');
  }
  vars.mark('nodes stored', 'bad');
  yield v.frame(
    idx === 0 ? 9 : 12,
    `Return ${result.join(' → ') || 'null'} after storing ${ids.length} node references`,
  );
  return result;
};

export default trace;
