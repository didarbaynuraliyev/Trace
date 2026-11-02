import type { Frame, TraceFn } from '@viz';

const MAIN_ROW = 1;
const LIFT_ROW = 0;
const LIMIT = 1500;

const trace: TraceFn<{ head: number[]; k: number }> = function* ({ head, k }, v) {
  const list = v.linked(`list  (k = ${k})`);
  const dummy = list.add('dummy', { row: MAIN_ROW, col: 0 });
  const ids = head.map((val, i) => list.add(val, { row: MAIN_ROW, col: i + 1 }));
  list.setNext(dummy, ids[0] ?? null);
  ids.forEach((id, i) => list.setNext(id, ids[i + 1] ?? null));
  const vars = v.vars();
  const stack = v.stack('stack  (holds up to k nodes)');
  const show = (id: string | null) => (id === null ? 'null' : String(list.value(id)));

  let frames = 0;
  const emit = function* (line: number, note: string): Generator<Frame, void, void> {
    if (frames < LIMIT) {
      frames++;
      yield v.frame(line, note);
    }
  };

  const relayout = () => {
    let col = 0;
    for (let id: string | null = dummy; id !== null; id = list.next(id)) {
      list.move(id, { row: MAIN_ROW, col: col++ });
    }
  };

  let tail = dummy;
  let curr: string | null = ids[0] ?? null;
  const buf: string[] = [];
  let maxStack = 0;

  list.pointer('tail', tail).pointer('curr', curr);
  vars.set('k', k).set('max stack size', 0);
  yield* emit(5, `Allocate an ArrayDeque stack of capacity k = ${k} to reverse one group at a time`);

  while (curr !== null) {
    const groupStart = curr;
    list.pointer('groupStart', groupStart);
    while (curr !== null && buf.length < k) {
      buf.push(curr);
      if (buf.length > maxStack) maxStack = buf.length;
      stack.push(show(curr)).mark(stack.length - 1, 'active');
      list.move(curr, { row: LIFT_ROW }).mark(curr, 'active');
      vars.set('max stack size', maxStack).mark('max stack size', 'bad');
      const next = list.next(curr);
      yield* emit(10, `Push ${show(curr)} onto stack (${buf.length} / ${k})`);
      curr = next;
      list.pointer('curr', curr);
    }

    if (buf.length < k) {
      list.setNext(tail, groupStart);
      relayout();
      yield* emit(
        14,
        `Only ${buf.length} < ${k} node${buf.length === 1 ? '' : 's'} left: leave tail.next = ${show(groupStart)} unreversed and return`,
      );
      break;
    }

    list.pointer('groupStart', null);
    while (buf.length > 0) {
      const node = buf.pop() as string;
      stack.pop();
      list.setNext(tail, node);
      tail = node;
      list.pointer('tail', tail).mark(node, 'active').keep(node, 'found');
      yield* emit(18, `Pop ${show(node)} from stack and attach after tail`);
    }
    list.setNext(tail, null);
    relayout();
    yield* emit(21, `Cap tail.next = null after finishing the reversed group`);
  }

  list.pointer('tail', null).pointer('curr', null).pointer('groupStart', null).mark(dummy, 'muted');
  const out: number[] = [];
  for (let id = list.next(dummy); id !== null; id = list.next(id)) out.push(list.value(id) as number);
  vars.mark('max stack size', 'bad');
  yield v.frame(23, `Return dummy.next: ${out.join(' → ')} (used O(k) = ${maxStack} stack slots)`);
  return out;
};

export default trace;
