import type { Frame, TraceFn } from '@viz';

const LIMIT = 1500;

const trace: TraceFn<{ head: number[] }> = function* ({ head }, v) {
  const list = v.linked('list');
  const ids = list.chain(head);
  const vars = v.vars();
  const stack = v.stack('call stack');
  const show = (id: string | null) => (id === null ? 'null' : String(list.value(id)));

  let calls = 0;
  let maxDepth = 0;
  let frames = 0;
  const emit = function* (line: number, note: string): Generator<Frame, void, void> {
    if (frames < LIMIT) {
      frames++;
      yield v.frame(line, note);
    }
  };

  vars.set('calls', 0).set('max stack depth', 0);

  function* rev(node: string | null, depth: number): Generator<Frame, string | null, void> {
    calls++;
    if (depth > maxDepth) maxDepth = depth;
    stack.push(`reverseList(${show(node)})`).mark(stack.length - 1, 'active');
    vars.set('calls', calls).set('max stack depth', maxDepth).mark('max stack depth', 'active');
    list.pointer('head', node);
    if (node !== null) list.mark(node, 'active');
    yield* emit(2, `Call reverseList(${show(node)}) — stack depth is ${depth}`);

    const next = node === null ? null : list.next(node);
    if (node === null || next === null) {
      if (node !== null) list.keep(node, 'found');
      yield* emit(
        4,
        node === null
          ? 'Base case: head is null, return null'
          : `Base case: ${show(node)}.next is null, so ${show(node)} is the new head`,
      );
      stack.pop();
      return node;
    }

    yield* emit(6, `Recurse on head.next (${show(next)}) to reverse the suffix first`);
    const newHead = yield* rev(next, depth + 1);

    list.pointer('head', node).mark(node, 'active').mark(next, 'compare');
    list.setNext(next, node);
    yield* emit(7, `Unwinding at ${show(node)}: head.next.next = head flips ${show(next)} → ${show(node)}`);

    list.setNext(node, null).keep(node, 'done');
    yield* emit(8, `Clear ${show(node)}.next = null so the old forward arrow doesn't form a cycle`);

    yield* emit(9, `Pass newHead (${show(newHead)}) back up to the caller`);
    stack.pop();
    return newHead;
  }

  const newHead = yield* rev(ids[0] ?? null, 1);
  list.pointer('head', null);

  const result: number[] = [];
  for (let id = newHead; id !== null; id = list.next(id)) {
    result.push(list.value(id) as number);
    list.keep(id, 'found');
  }
  if (maxDepth > 1) vars.mark('max stack depth', 'bad');
  yield v.frame(
    9,
    `Done: return ${result.join(' → ') || 'null'} after peaking at ${maxDepth} stack frame${maxDepth === 1 ? '' : 's'}`,
  );
  return result;
};

export default trace;
