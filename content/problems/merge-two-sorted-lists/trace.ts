import type { LinkedHandle, TraceFn } from '@viz';

function build(list: LinkedHandle, values: number[], row: number): string[] {
  const ids = values.map((value, i) => list.add(value, { row, col: i + 1 }));
  ids.forEach((id, i) => list.setNext(id, ids[i + 1] ?? null));
  return ids;
}

function chainText(list: LinkedHandle, from: string | null): string {
  const values: string[] = [];
  for (let id = from; id !== null; id = list.next(id)) values.push(String(list.value(id)));
  return values.join(' → ');
}

const trace: TraceFn<{ list1: number[]; list2: number[] }> = function* ({ list1, list2 }, v) {
  const list = v.linked('list1 (top), list2 (middle), merged (bottom)');
  let a: string | null = build(list, list1, 0)[0] ?? null;
  let b: string | null = build(list, list2, 1)[0] ?? null;
  const vars = v.vars();
  const show = (id: string | null) => (id === null ? 'null' : (list.value(id) as number));
  list.pointer('list1', a).pointer('list2', b);
  vars.set('list1', show(a)).set('list2', show(b));
  yield v.frame(2, 'Both lists are sorted, so the smallest node left is always at one of the two fronts');

  const dummy = list.add('dummy', { row: 2, col: 0 });
  list.pointer('dummy', dummy).mark(dummy, 'active');
  yield v.frame(3, 'A placeholder node sits in front of the answer, so the first real node needs no special case');
  let tail = dummy;
  list.pointer('tail', tail);
  yield v.frame(4, 'tail is the last node of the merged list; for now that is the placeholder');

  let col = 1;
  let step = 0;
  while (a !== null && b !== null) {
    const va = list.value(a) as number;
    const vb = list.value(b) as number;
    const fromFirst = va <= vb;
    const pick: string = fromFirst ? a : b;
    const source = fromFirst ? 'list1' : 'list2';
    list.mark(pick, 'active').mark(fromFirst ? b : a, 'compare');
    yield v.frame(6, fromFirst
      ? `${va} ≤ ${vb}: list1's front is the smallest node left`
      : `${va} > ${vb}: list2's front is the smallest node left`);

    list.setNext(tail, pick).move(pick, { row: 2, col: col++ }).mark(pick, 'active');
    yield v.frame(fromFirst ? 7 : 10, `Hook ${show(pick)} after tail. It still points into ${source}, which is fine for now`);

    const rest = list.next(pick);
    if (fromFirst) a = rest;
    else b = rest;
    list.pointer(source, rest);
    vars.set(source, show(rest)).mark(source, 'active');
    yield v.frame(fromFirst ? 8 : 11, rest === null
      ? `${source} is used up`
      : `${source} moves on to ${show(rest)}, its next candidate`);

    tail = pick;
    list.pointer('tail', tail).keep(tail, 'done');
    yield v.frame(13, `tail moves to ${show(tail)}, the new end of the merged list`, step === 1 ? 'insight' : undefined);
    step++;
  }

  yield v.frame(5, a === null && b === null
    ? 'Both lists are empty, so there is nothing to compare'
    : `${a === null ? 'list1' : 'list2'} is empty, so there is nothing left to compare`);

  const rest = a ?? b;
  list.setNext(tail, rest);
  for (let id = rest; id !== null; id = list.next(id)) list.move(id, { row: 2, col: col++ }).mark(id, 'active');
  yield v.frame(15, rest === null
    ? 'Nothing is left over, so the merged list ends at tail'
    : `One assignment attaches the rest (${chainText(list, rest)}): it is already sorted and nothing in it is smaller than tail`);

  const result: number[] = [];
  for (let id = list.next(dummy); id !== null; id = list.next(id)) {
    result.push(list.value(id) as number);
    list.keep(id, 'found');
  }
  list.keep(dummy, 'muted');
  yield v.frame(16, result.length
    ? `Return dummy.next, skipping the placeholder: ${result.join(' → ')}`
    : 'Return dummy.next, which is null: both lists were empty');
  return result;
};

export default trace;
