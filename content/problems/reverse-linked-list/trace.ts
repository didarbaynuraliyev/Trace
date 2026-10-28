import type { TraceFn } from '@viz';

const trace: TraceFn<{ head: number[] }> = function* ({ head }, v) {
  const list = v.linked('list');
  const ids = list.chain(head);
  const vars = v.vars();
  const name = (id: string | null) => (id === null ? 'null' : String(list.value(id)));
  let prev: string | null = null;
  let curr: string | null = ids[0] ?? null;

  vars.set('prev', 'null');
  yield v.frame(3, 'prev starts as null: the reversed part is empty');
  list.pointer('curr', curr);
  vars.set('curr', name(curr));
  yield v.frame(4, curr === null ? 'The list is empty, so there is nothing to reverse' : `curr starts at the head, ${name(curr)}`);

  let first = true;
  while (curr !== null) {
    const next = list.next(curr);
    list.pointer('next', next);
    vars.set('next', name(next)).mark('next', 'active');
    yield v.frame(6, `Bookmark the rest of the list: next = ${name(next)}`);
    list.setNext(curr, prev).mark(curr, 'active');
    yield v.frame(7, `Flip the arrow: ${name(curr)} now points back to ${name(prev)}`, first ? 'insight' : undefined);
    first = false;
    prev = curr;
    list.pointer('prev', prev).keep(prev, 'done');
    vars.set('prev', name(prev)).mark('prev', 'active');
    yield v.frame(8, `prev moves to ${name(prev)}, the new head of the reversed part`);
    curr = next;
    list.pointer('curr', curr).pointer('next', null);
    vars.set('curr', name(curr)).mark('curr', 'active');
    yield v.frame(9, curr === null ? 'curr fell off the end: every arrow is flipped' : `curr moves on to ${name(curr)}`);
  }

  const result: number[] = [];
  for (let id = prev; id !== null; id = list.next(id)) result.push(list.value(id) as number);
  if (prev) list.keep(prev, 'found');
  yield v.frame(11, `Return prev: ${result.join(' → ') || 'null'}`);
  return result;
};

export default trace;
