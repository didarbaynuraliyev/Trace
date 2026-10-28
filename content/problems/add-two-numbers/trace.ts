import type { TraceFn } from '@viz';

const PLACES = ['ones', 'tens', 'hundreds', 'thousands'];
const place = (c: number) => (c < PLACES.length ? `the ${PLACES[c]} column` : `column ${c + 1}`);
const capital = (s: string) => s.charAt(0).toUpperCase() + s.slice(1);
const asNumber = (digits: readonly number[]) => [...digits].reverse().join('');

const trace: TraceFn<{ l1: number[]; l2: number[] }> = function* ({ l1, l2 }, v) {
  const list = v.linked('l1 (top) + l2 (middle) = answer (bottom)');
  const row = (digits: number[], r: number) => {
    const ids = digits.map((d, k) => list.add(d, { row: r, col: k + 1 }));
    ids.forEach((id, k) => list.setNext(id, ids[k + 1] ?? null));
    return ids;
  };
  const a = row(l1, 0);
  const b = row(l2, 1);
  const vars = v.vars();
  list.pointer('l1', a[0] ?? null).pointer('l2', b[0] ?? null);
  yield v.frame(2, `The lists hold ${asNumber(l1)} and ${asNumber(l2)}. Each head is a ones digit, so the columns already line up on the left.`);

  const dummy = list.add('dummy', { row: 2, col: 0 });
  let tail = dummy;
  list.pointer('tail', tail);
  yield v.frame(4, 'A dummy node starts the answer, so every digit is attached the same way: right after tail');

  let carry = 0;
  vars.set('carry', carry);
  yield v.frame(5, 'Nothing carries into the first column');

  let i = 0;
  let j = 0;
  let c = 0;
  let labelled = false;
  const out: number[] = [];
  while (i < a.length || j < b.length || carry !== 0) {
    let sum = carry;
    const column = [a[i], b[j]].filter((id): id is string => id !== undefined);
    list.mark(column, 'active');
    vars.set('sum', sum).mark('sum', 'active');
    const missing = i >= a.length ? 'l1' : j >= b.length ? 'l2' : null;
    yield v.frame(
      7,
      column.length === 0
        ? `Both lists are used up, but a carry of ${carry} is left, so it becomes one more digit`
        : missing
          ? `${capital(place(c))}: ${missing} has no digit here, so it counts as 0. Start the sum with the carry, ${carry}.`
          : `${capital(place(c))}: start the sum with the carry, ${carry}`,
    );

    if (i < a.length) {
      sum += l1[i];
      list.mark(a[i], 'active');
      vars.set('sum', sum).mark('sum', 'active');
      yield v.frame(9, `Add l1's digit ${l1[i]}: sum = ${sum}`);
      list.keep(a[i], 'done');
      i++;
      list.pointer('l1', a[i] ?? null);
    }
    if (j < b.length) {
      sum += l2[j];
      list.mark(b[j], 'active');
      vars.set('sum', sum).mark('sum', 'active');
      yield v.frame(13, `Add l2's digit ${l2[j]}: sum = ${sum}`);
      list.keep(b[j], 'done');
      j++;
      list.pointer('l2', b[j] ?? null);
    }

    carry = Math.trunc(sum / 10);
    const digit = sum % 10;
    vars.set('carry', carry).mark('carry', 'active');
    const insight: boolean = carry === 1 && !labelled;
    labelled ||= insight;
    yield v.frame(
      16,
      carry === 1
        ? `${sum} does not fit in one digit: keep ${digit} in this column and carry 1 into the next one`
        : `${sum} fits in one digit, so nothing carries over`,
      insight ? 'insight' : undefined,
    );

    const node = list.add(digit, { row: 2, col: c + 1 });
    list.setNext(tail, node);
    tail = node;
    out.push(digit);
    list.pointer('tail', tail).keep(node, 'found').mark(node, 'active');
    yield v.frame(17, `Attach a new node ${digit} after tail and move tail onto it`);
    c++;
  }

  vars.set('carry', carry);
  yield v.frame(6, 'l1 and l2 are both null and the carry is 0, so the sum is complete');
  list.pointer('tail', null).mark(dummy, 'muted');
  yield v.frame(20, `Skip the dummy and return ${out.join(' → ')}, which is ${asNumber(out)}`);
  return out;
};

export default trace;
