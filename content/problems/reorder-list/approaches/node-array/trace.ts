import type { LinkedHandle, TraceFn } from '@viz';

function chainFrom(list: LinkedHandle, from: string | null): string[] {
  const out: string[] = [];
  for (let id = from; id !== null; id = list.next(id)) out.push(id);
  return out;
}

const trace: TraceFn<{ head: number[] }> = function* ({ head }, v) {
  const list = v.linked('list');
  const ids = list.chain(head);
  const arr = v.array('nodes', [] as number[]);
  const vars = v.vars();
  const show = (id: string | null) => (id === null ? 'null' : String(list.value(id)));

  vars.set('nodes stored', 0);
  yield v.frame(3, 'Allocate an ArrayList so we can index from both ends in O(1)');

  let curr: string | null = ids[0] ?? null;
  list.pointer('curr', curr);
  while (curr !== null) {
    const val = list.value(curr) as number;
    arr.push(val).mark(arr.values.length - 1, 'active');
    list.mark(curr, 'active');
    vars.set('nodes stored', arr.values.length).mark('nodes stored', 'active');
    yield v.frame(5, `Store reference to ${val} at nodes[${arr.values.length - 1}]`);
    curr = list.next(curr);
    list.pointer('curr', curr);
  }
  list.pointer('curr', null);

  let lo = 0;
  let hi = ids.length - 1;
  arr.pointer('lo', lo).pointer('hi', hi);
  vars.set('lo', lo).set('hi', hi);
  yield v.frame(8, `Two indices start at the ends: lo = 0 (${show(ids[lo])}), hi = ${hi} (${show(ids[hi])})`);

  while (lo < hi) {
    arr.mark(lo, 'active').mark(hi, 'compare');
    list.setNext(ids[lo], ids[hi]).mark(ids[lo], 'active').keep(ids[lo], 'done');
    yield v.frame(10, `nodes[${lo}].next = nodes[${hi}]: point ${show(ids[lo])} → ${show(ids[hi])}`);

    lo++;
    arr.pointer('lo', lo);
    vars.set('lo', lo).mark('lo', 'active');
    if (lo === hi) {
      yield v.frame(13, `lo == hi (${lo}): pointers met at ${show(ids[lo])}, break out of the loop`);
      break;
    }

    arr.mark(hi, 'active').mark(lo, 'compare');
    list.setNext(ids[hi], ids[lo]).mark(ids[hi], 'active').keep(ids[hi], 'done');
    yield v.frame(15, `nodes[${hi}].next = nodes[${lo}]: point ${show(ids[hi])} → ${show(ids[lo])}`);

    hi--;
    arr.pointer('hi', hi);
    vars.set('hi', hi).mark('hi', 'active');
    yield v.frame(16, `Advance inward: lo = ${lo} (${show(ids[lo])}), hi = ${hi} (${show(ids[hi])})`);
  }

  list.setNext(ids[lo], null).mark(ids[lo], 'active');
  arr.mark(lo, 'active');
  yield v.frame(18, `Terminate the new tail: nodes[${lo}].next = null on ${show(ids[lo])} so there is no cycle`);

  arr.pointer('lo', null).pointer('hi', null);
  const order = chainFrom(list, ids[0]);
  order.forEach((id, col) => list.move(id, { row: 0, col }).keep(id, 'found'));
  vars.mark('nodes stored', 'bad');
  yield v.frame(
    19,
    `Reordered: ${order.map(show).join(' → ')} using ${ids.length} extra array slots`,
  );
  return order.map((id) => list.value(id) as number);
};

export default trace;
