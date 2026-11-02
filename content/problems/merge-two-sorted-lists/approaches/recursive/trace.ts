import type { Frame, LinkedHandle, TraceFn } from '@viz';

function build(list: LinkedHandle, values: number[], row: number): string[] {
  const ids = values.map((value, i) => list.add(value, { row, col: i }));
  ids.forEach((id, i) => list.setNext(id, ids[i + 1] ?? null));
  return ids;
}

function chainText(list: LinkedHandle, from: string | null): string {
  const values: string[] = [];
  for (let id = from; id !== null; id = list.next(id)) values.push(String(list.value(id)));
  return values.join(' → ');
}

const LIMIT = 1500;

const trace: TraceFn<{ list1: number[]; list2: number[] }> = function* ({ list1, list2 }, v) {
  const list = v.linked('list1 (top), list2 (middle), merged (bottom)');
  const a0: string | null = build(list, list1, 0)[0] ?? null;
  const b0: string | null = build(list, list2, 1)[0] ?? null;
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

  function* merge(a: string | null, b: string | null, depth: number): Generator<Frame, string | null, void> {
    calls++;
    if (depth > maxDepth) maxDepth = depth;
    stack.push(`merge(${show(a)}, ${show(b)})`).mark(stack.length - 1, 'active');
    vars.set('calls', calls).set('max stack depth', maxDepth).mark('max stack depth', 'active');
    list.pointer('list1', a).pointer('list2', b);
    if (a !== null) list.mark(a, 'active');
    if (b !== null) list.mark(b, 'compare');
    yield* emit(2, `Call mergeTwoLists(${show(a)}, ${show(b)}) at stack depth ${depth}`);

    if (a === null) {
      yield* emit(4, b === null ? 'list1 is null, so return list2 (also null)' : `list1 is null: return remaining list2 (${chainText(list, b)})`);
      stack.pop();
      return b;
    }
    if (b === null) {
      yield* emit(7, `list2 is null: return remaining list1 (${chainText(list, a)})`);
      stack.pop();
      return a;
    }

    const va = list.value(a) as number;
    const vb = list.value(b) as number;
    if (va <= vb) {
      const nextA = list.next(a);
      list.mark(a, 'active').mark(b, 'compare');
      yield* emit(9, `${va} ≤ ${vb}: ${va} goes first; recurse to merge(${show(nextA)}, ${show(b)})`);
      const mergedTail = yield* merge(nextA, b, depth + 1);
      list.pointer('list1', a).setNext(a, mergedTail).mark(a, 'active').keep(a, 'done');
      yield* emit(10, `Unwind at ${va}: set ${va}.next = ${show(mergedTail)} and return ${va}`);
      stack.pop();
      return a;
    } else {
      const nextB = list.next(b);
      list.mark(b, 'active').mark(a, 'compare');
      yield* emit(13, `${va} > ${vb}: ${vb} goes first; recurse to merge(${show(a)}, ${show(nextB)})`);
      const mergedTail = yield* merge(a, nextB, depth + 1);
      list.pointer('list2', b).setNext(b, mergedTail).mark(b, 'active').keep(b, 'done');
      yield* emit(14, `Unwind at ${vb}: set ${vb}.next = ${show(mergedTail)} and return ${vb}`);
      stack.pop();
      return b;
    }
  }

  const head = yield* merge(a0, b0, 1);
  list.pointer('list1', null).pointer('list2', null);

  const result: number[] = [];
  let col = 0;
  for (let id = head; id !== null; id = list.next(id)) {
    result.push(list.value(id) as number);
    list.move(id, { row: 2, col: col++ }).keep(id, 'found');
  }
  if (maxDepth > 1) vars.mark('max stack depth', 'bad');
  yield v.frame(
    11,
    result.length
      ? `Return ${result.join(' → ')} after ${maxDepth} nested stack frames`
      : 'Both lists were empty: return null',
  );
  return result;
};

export default trace;
