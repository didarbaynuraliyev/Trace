import type { Frame, TraceFn } from '@viz';

const asNumber = (digits: readonly number[]) => [...digits].reverse().join('');
const LIMIT = 1500;

const trace: TraceFn<{ l1: number[]; l2: number[] }> = function* ({ l1, l2 }, v) {
  const list = v.linked('l1 (top) + l2 (middle) = answer (bottom)');
  const buildRow = (digits: number[], r: number) => {
    const ids = digits.map((d, k) => list.add(d, { row: r, col: k }));
    ids.forEach((id, k) => list.setNext(id, ids[k + 1] ?? null));
    return ids;
  };
  const a = buildRow(l1, 0);
  const b = buildRow(l2, 1);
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

  vars.set('carry', 0).set('max stack depth', 0);
  yield* emit(3, `Start add(l1, l2, 0) for ${asNumber(l1)} + ${asNumber(l2)}`);

  function* add(
    i: number,
    j: number,
    carry: number,
    col: number,
    depth: number,
  ): Generator<Frame, { id: string | null; digits: number[] }, void> {
    if (depth > maxDepth) maxDepth = depth;
    const n1 = a[i] ?? null;
    const n2 = b[j] ?? null;
    stack.push(`add(${show(n1)}, ${show(n2)}, carry=${carry})`).mark(stack.length - 1, 'active');
    list.pointer('l1', n1).pointer('l2', n2);
    vars.set('carry', carry).set('max stack depth', maxDepth).mark('max stack depth', 'active');

    if (n1 === null && n2 === null && carry === 0) {
      yield* emit(8, 'Base case: l1 == null, l2 == null, and carry == 0 → return null');
      stack.pop();
      return { id: null, digits: [] };
    }

    let sum = carry;
    if (n1 !== null) {
      sum += l1[i];
      list.mark(n1, 'active');
    }
    if (n2 !== null) {
      sum += l2[j];
      list.mark(n2, 'active');
    }
    const digit = sum % 10;
    const nextCarry = Math.trunc(sum / 10);
    vars.set('sum', sum).mark('sum', 'active');
    const node = list.add(digit, { row: 2, col });
    list.mark(node, 'active');
    yield* emit(
      17,
      `Column ${col + 1}: sum = ${sum} → create digit ${digit} and recurse with carry ${nextCarry}`,
    );
    if (n1 !== null) list.keep(n1, 'done');
    if (n2 !== null) list.keep(n2, 'done');

    const rest = yield* add(i + 1, j + 1, nextCarry, col + 1, depth + 1);
    list.setNext(node, rest.id).mark(node, 'active').keep(node, 'found');
    yield* emit(19, `Unwind column ${col + 1}: attach ${digit}.next = ${show(rest.id)} and return ${digit}`);
    stack.pop();
    return { id: node, digits: [digit, ...rest.digits] };
  }

  const res = yield* add(0, 0, 0, 0, 1);
  list.pointer('l1', null).pointer('l2', null);
  vars.mark('max stack depth', 'bad');
  yield v.frame(
    3,
    `Return ${res.digits.join(' → ')} (${asNumber(res.digits)}) after ${maxDepth} stack frames`,
  );
  return res.digits;
};

export default trace;
