import type { TraceFn } from '@viz';

const trace: TraceFn<{ head: number[] }> = function* ({ head }, v) {
  const list = v.linked('list');
  const ids = list.chain(head);
  const nodes = v.array('nodes  (saved references)', [] as string[]);
  const vars = v.vars();

  vars.set('nodes stored', 0);
  if (ids.length === 0) {
    yield v.frame(3, 'head is null: an empty list needs no reversal');
    yield v.frame(4, 'Return null');
    return [];
  }

  yield v.frame(6, 'Allocate an ArrayList to collect every node reference in order');

  let curr: string | null = ids[0];
  list.pointer('curr', curr);
  let idx = 0;
  while (curr !== null) {
    const val = list.value(curr) as number;
    nodes.push(`#${idx}:${val}`).mark(idx, 'active');
    list.mark(curr, 'active');
    vars.set('nodes stored', idx + 1).mark('nodes stored', 'active');
    yield v.frame(8, `Append node #${idx} (value ${val}) to nodes (${idx + 1} stored)`);
    curr = list.next(curr);
    list.pointer('curr', curr);
    idx++;
  }
  list.pointer('curr', null);
  yield v.frame(7, `curr reached null: all ${ids.length} node references sit in the array`);

  for (let i = ids.length - 1; i > 0; i--) {
    nodes.pointer('i', i).mark(i, 'active').mark(i - 1, 'compare');
    list.setNext(ids[i], ids[i - 1]).mark(ids[i], 'active').keep(ids[i], 'done');
    yield v.frame(
      11,
      `nodes[${i}].next = nodes[${i - 1}]: point ${list.value(ids[i])} back to ${list.value(ids[i - 1])}`,
    );
  }
  nodes.pointer('i', 0).mark(0, 'active');
  list.setNext(ids[0], null).mark(ids[0], 'active').keep(ids[0], 'done');
  yield v.frame(13, `nodes[0].next = null: the old head (${list.value(ids[0])}) is now the tail`);

  nodes.pointer('i', null);
  const newHead = ids[ids.length - 1];
  const result: number[] = [];
  for (let id: string | null = newHead; id !== null; id = list.next(id)) {
    result.push(list.value(id) as number);
    list.keep(id, 'found');
  }
  vars.mark('nodes stored', 'bad');
  yield v.frame(
    14,
    `Return nodes[${ids.length - 1}] (${result.join(' → ')}), having held ${ids.length} references in extra memory`,
  );
  return result;
};

export default trace;
