import type { Frame, LinkedHandle, TraceFn } from '@viz';

function chainFrom(list: LinkedHandle, from: string | null): string[] {
  const out: string[] = [];
  for (let id = from; id !== null; id = list.next(id)) out.push(id);
  return out;
}

const LIMIT = 1500;

const trace: TraceFn<{ head: number[] }> = function* ({ head }, v) {
  const list = v.linked('list');
  const ids = list.chain(head);
  const vars = v.vars();
  const show = (id: string | null) => (id === null ? 'null' : String(list.value(id)));

  let steps = 0;
  let frames = 0;
  const emit = function* (line: number, note: string): Generator<Frame, void, void> {
    if (frames < LIMIT) {
      frames++;
      yield v.frame(line, note);
    }
  };

  let curr: string | null = ids[0] ?? null;
  list.pointer('curr', curr);
  vars.set('tail-scan steps', 0);
  yield* emit(3, `curr starts at head (${show(curr)}); each round scans all the way to the current tail`);

  while (curr !== null && list.next(curr) !== null && list.next(list.next(curr) as string) !== null) {
    let prevTail: string = curr;
    list.pointer('prevTail', prevTail).mark(curr, 'active');
    yield* emit(5, `Start prevTail at curr (${show(curr)}) to hunt for the node just before the tail`);

    while (list.next(list.next(prevTail) as string) !== null) {
      prevTail = list.next(prevTail) as string;
      steps++;
      list.pointer('prevTail', prevTail).mark(prevTail, 'bad');
      vars.set('tail-scan steps', steps).mark('tail-scan steps', 'bad');
      yield* emit(7, `Re-walk across ${show(prevTail)} looking for the end (${steps} scan step${steps === 1 ? '' : 's'})`);
    }

    const tail = list.next(prevTail) as string;
    list.pointer('tail', tail).mark(tail, 'active').mark(prevTail, 'compare');
    yield* emit(9, `Found tail = ${show(tail)} right after prevTail = ${show(prevTail)}`);

    list.setNext(prevTail, null);
    yield* emit(10, `Unlink tail: ${show(prevTail)}.next = null`);

    const nextCurr = list.next(curr) as string;
    list.setNext(tail, nextCurr).setNext(curr, tail);
    list.keep([curr, tail], 'done').mark(tail, 'active');
    yield* emit(12, `Splice ${show(tail)} between ${show(curr)} and ${show(nextCurr)}`);

    curr = nextCurr;
    list.pointer('curr', curr).pointer('prevTail', null).pointer('tail', null);
    const order = chainFrom(list, ids[0]);
    order.forEach((id, col) => list.move(id, { row: 0, col }));
    yield* emit(13, `Advance curr to ${show(curr)} and repeat the tail hunt on the remaining middle`);
  }

  list.pointer('curr', null);
  const finalOrder = chainFrom(list, ids[0]);
  finalOrder.forEach((id, col) => list.move(id, { row: 0, col }).keep(id, 'found'));
  if (steps > 0) vars.mark('tail-scan steps', 'bad');
  yield v.frame(
    4,
    `Done: ${finalOrder.map(show).join(' → ')} after ${steps} repeated tail-scan step${steps === 1 ? '' : 's'}`,
  );
  return finalOrder.map((id) => list.value(id) as number);
};

export default trace;
