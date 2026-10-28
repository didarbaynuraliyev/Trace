import type { TraceFn } from '@viz';

const MAIN_ROW = 1;
const LIFT_ROW = 0;

const trace: TraceFn<{ head: number[]; k: number }> = function* ({ head, k }, v) {
  const list = v.linked(`list  (k = ${k})`);
  const dummy = list.add('dummy', { row: MAIN_ROW, col: 0 });
  const ids = head.map((val, i) => list.add(val, { row: MAIN_ROW, col: i + 1 }));
  list.setNext(dummy, ids[0] ?? null);
  ids.forEach((id, i) => list.setNext(id, ids[i + 1] ?? null));
  const vars = v.vars();
  const name = (id: string | null) => (id === null ? 'null' : String(list.value(id)));
  const relayout = () => {
    let col = 0;
    for (let id: string | null = dummy; id !== null; id = list.next(id)) list.move(id, { row: MAIN_ROW, col: col++ });
  };

  let groupPrev = dummy;
  vars.set('k', k);
  list.pointer('groupPrev', groupPrev);
  yield v.frame(4, 'A dummy node in front of head gives the first group a groupPrev, just like every later group');

  let labelled = false;
  let groups = 0;
  for (;;) {
    let kth: string | null = groupPrev;
    const group: string[] = [];
    for (let i = 0; i < k && kth !== null; i++) {
      kth = list.next(kth);
      if (kth !== null) group.push(kth);
    }
    if (kth === null) {
      list.mark(group, 'compare');
      yield v.frame(
        8,
        group.length === 0
          ? 'No nodes are left after groupPrev, so every group has been handled'
          : `Only ${group.length} node${group.length > 1 ? 's' : ''} (${group.map(name).join(', ')}) left after groupPrev, fewer than k = ${k}: they stay in order`,
      );
      break;
    }
    list.pointer('kth', kth).mark(group, 'compare');
    yield v.frame(6, `Count ${k} node${k > 1 ? 's' : ''} past groupPrev and land on kth = ${name(kth)}: ${group.map(name).join(', ')} is a full group`);

    const groupNext = list.next(kth);
    list.pointer('groupNext', groupNext);
    group.forEach((id) => list.move(id, { row: LIFT_ROW }));
    vars.set('group', groups + 1);
    yield v.frame(
      10,
      groupNext === null
        ? 'groupNext = null: nothing follows this group. The group is raised so its arrows are easy to follow.'
        : `groupNext = ${name(groupNext)}, the first node after the group. The group is raised so its arrows are easy to follow.`,
    );

    let prev: string | null = groupNext;
    let curr: string | null = list.next(groupPrev);
    list.pointer('prev', prev).pointer('curr', curr);
    yield v.frame(12, `prev starts at groupNext, not null: once flipped, the group's first node has to point at whatever follows the group`);

    while (curr !== groupNext) {
      const node = curr as string;
      const next = list.next(node);
      list.setNext(node, prev).pointer('next', next).mark(node, 'active');
      const insight = !labelled;
      labelled = true;
      yield v.frame(
        15,
        prev === groupNext
          ? `Save next = ${name(next)}, then point ${name(node)} at prev = ${name(prev)}, the node after the group`
          : `Save next = ${name(next)}, then point ${name(node)} back at prev = ${name(prev)}`,
        insight ? 'insight' : undefined,
      );
      prev = node;
      curr = next;
      list.pointer('prev', prev).pointer('curr', curr).pointer('next', null).keep(node, 'done');
      yield v.frame(17, curr === groupNext ? 'curr reached groupNext, so the whole group is reversed' : `Step forward: prev = ${name(prev)}, curr = ${name(curr)}`);
    }

    const first = list.next(groupPrev) as string;
    list.setNext(groupPrev, kth).pointer('prev', null).pointer('curr', null).mark(kth, 'active');
    yield v.frame(
      20,
      first === kth
        ? `Point groupPrev (${name(groupPrev)}) at kth = ${name(kth)}. A one-node group is its own front and back.`
        : `groupPrev (${name(groupPrev)}) still points at ${name(first)}. Point it at kth = ${name(kth)}, the group's new front.`,
    );

    groupPrev = first;
    relayout();
    list.pointer('groupPrev', groupPrev).pointer('kth', null).pointer('groupNext', null).keep(group, 'found');
    groups++;
    yield v.frame(
      21,
      first === kth
        ? `${name(first)} is done, so it becomes groupPrev for the next group`
        : `${name(first)} was the group's first node and is now its last, so it becomes groupPrev for the next group`,
    );
  }

  const out: number[] = [];
  for (let id = list.next(dummy); id !== null; id = list.next(id)) out.push(list.value(id) as number);
  list.pointer('groupPrev', null).mark(dummy, 'muted');
  yield v.frame(23, `Return dummy.next: ${out.join(' → ')}`);
  return out;
};

export default trace;
