import type { Frame, TraceFn } from '@viz';

const LIMIT = 1500;

const trace: TraceFn<{ head: number[]; k: number }> = function* ({ head, k }, v) {
  const list = v.linked(`list  (k = ${k})`);
  const ids = list.chain(head);
  const vars = v.vars();
  const stack = v.stack('call stack');
  const show = (id: string | null) => (id === null ? 'null' : String(list.value(id)));

  let maxDepth = 0;
  let frames = 0;
  const emit = function* (line: number, note: string): Generator<Frame, void, void> {
    if (frames < LIMIT) {
      frames++;
      yield v.frame(line, note);
    }
  };

  vars.set('k', k).set('max stack depth', 0);

  function* revGroup(start: string | null, depth: number): Generator<Frame, string | null, void> {
    if (depth > maxDepth) maxDepth = depth;
    stack.push(`reverseKGroup(${show(start)}, ${k})`).mark(stack.length - 1, 'active');
    vars.set('max stack depth', maxDepth).mark('max stack depth', 'bad');

    let probe = start;
    list.pointer('probe', probe);
    for (let i = 0; i < k; i++) {
      if (probe === null) {
        yield* emit(
          6,
          start === null
            ? 'Base case: head is null, return null'
            : `Base case: fewer than k = ${k} nodes remain from ${show(start)}, so leave them as-is`,
        );
        list.pointer('probe', null);
        stack.pop();
        return start;
      }
      list.mark(probe, 'compare');
      probe = list.next(probe);
      list.pointer('probe', probe);
    }

    yield* emit(10, `Found ${k} nodes starting at ${show(start)}; recurse on probe = ${show(probe)} first`);
    let prev = yield* revGroup(probe, depth + 1);

    let curr = start;
    list.pointer('prev', prev).pointer('curr', curr);
    for (let i = 0; i < k; i++) {
      const node = curr as string;
      const next = list.next(node);
      list.setNext(node, prev).mark(node, 'active').keep(node, 'found');
      yield* emit(14, `Unwind group at ${show(start)}: point ${show(node)} → ${show(prev)}`);
      prev = node;
      curr = next;
      list.pointer('prev', prev).pointer('curr', curr);
    }

    list.pointer('prev', null).pointer('curr', null);
    yield* emit(18, `Return new group head ${show(prev)} to caller`);
    stack.pop();
    return prev;
  }

  const newHead = yield* revGroup(ids[0] ?? null, 1);
  const order: string[] = [];
  for (let id = newHead; id !== null; id = list.next(id)) order.push(id);
  order.forEach((id, c) => list.move(id, { row: 0, col: c }).keep(id, 'found'));
  const out = order.map((id) => list.value(id) as number);
  vars.mark('max stack depth', 'bad');
  yield v.frame(18, `Return ${out.join(' → ')} (peaked at ${maxDepth} recursive frames = O(n / k) stack space)`);
  return out;
};

export default trace;
