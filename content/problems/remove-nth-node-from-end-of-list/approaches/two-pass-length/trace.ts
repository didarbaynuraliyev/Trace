import type { TraceFn } from '@viz';

const trace: TraceFn<{ head: number[]; n: number }> = function* ({ head, n }, v) {
  const list = v.linked('list (placeholder below)');
  const ids = head.map((value, i) => list.add(value, { row: 0, col: i + 1 }));
  ids.forEach((id, i) => list.setNext(id, ids[i + 1] ?? null));
  const vars = v.vars();
  const show = (id: string | null) => (id === null ? 'null' : String(list.value(id)));

  let length = 0;
  let visits = 0;
  vars.set('n', n).set('length', 0).set('node visits', 0);
  yield v.frame(3, 'Pass 1: walk the whole list just to measure its length');

  let curr: string | null = ids[0] ?? null;
  list.pointer('curr', curr);
  while (curr !== null) {
    length++;
    visits++;
    list.mark(curr, 'active');
    vars.set('length', length).set('node visits', visits).mark('length', 'active');
    yield v.frame(5, `Count ${show(curr)}: length = ${length}`);
    curr = list.next(curr);
    list.pointer('curr', curr);
  }
  list.pointer('curr', null);
  yield v.frame(4, `Pass 1 reached null: total length L = ${length}`);

  const dummy = list.add('dummy', { row: 1, col: 0 });
  list.setNext(dummy, ids[0] ?? null).pointer('dummy', dummy).mark(dummy, 'active');
  let prev = dummy;
  list.pointer('prev', prev);
  const steps = length - n;
  vars.set('steps (L − n)', steps);
  yield v.frame(8, `Pass 2: start prev on dummy and walk L − n = ${length} − ${n} = ${steps} step${steps === 1 ? '' : 's'}`);

  for (let i = 0; i < steps; i++) {
    prev = list.next(prev) as string;
    visits++;
    list.pointer('prev', prev).mark(prev, 'bad');
    vars.set('node visits', visits).mark('node visits', 'bad');
    yield v.frame(10, `Pass 2 re-walks ${show(prev)} (step ${i + 1} of ${steps})`);
  }

  const target = list.next(prev) as string;
  const after = list.next(target);
  const col = ids.indexOf(target) + 1;
  list.setNext(prev, after).move(target, { row: 1, col }).keep(target, 'bad');
  if (after !== null) list.mark(after, 'active');
  yield v.frame(12, `prev.next = prev.next.next: ${show(prev)} skips ${show(target)} → ${show(after)}`);

  const result: number[] = [];
  for (let id = list.next(dummy); id !== null; id = list.next(id)) {
    result.push(list.value(id) as number);
    list.keep(id, 'found');
  }
  list.keep(dummy, 'muted');
  yield v.frame(
    13,
    `Return dummy.next: ${result.join(' → ') || 'null'} (${visits} total node visits across two passes)`,
  );
  return result;
};

export default trace;
