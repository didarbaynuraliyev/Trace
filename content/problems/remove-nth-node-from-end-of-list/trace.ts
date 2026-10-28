import type { TraceFn } from '@viz';

const ordinal = (k: number) => {
  const tens = k % 100;
  const suffix = tens >= 11 && tens <= 13 ? 'th' : (['th', 'st', 'nd', 'rd'][k % 10] ?? 'th');
  return `${k}${suffix}`;
};

const trace: TraceFn<{ head: number[]; n: number }> = function* ({ head, n }, v) {
  const list = v.linked('list (placeholder below)');
  const ids = head.map((value, i) => list.add(value, { row: 0, col: i + 1 }));
  ids.forEach((id, i) => list.setNext(id, ids[i + 1] ?? null));
  const vars = v.vars();
  const show = (id: string | null) => (id === null ? 'null' : String(list.value(id)));
  const gapName = 'gap (left → right)';
  vars.set('n', n);
  yield v.frame(2, `Remove the ${ordinal(n)} node from the end, without measuring the length first`);

  const dummy = list.add('dummy', { row: 1, col: 0 });
  list.setNext(dummy, ids[0] ?? null).pointer('dummy', dummy).mark(dummy, 'active');
  yield v.frame(3, 'A placeholder in front of head: then even removing the head is just "skip the node after left"');
  let left = dummy;
  list.pointer('left', left);
  yield v.frame(4, 'left starts on the placeholder');
  let right: string | null = ids[0] ?? null;
  let gap = 1;
  list.pointer('right', right);
  vars.set(gapName, gap);
  yield v.frame(5, 'right starts on head, already one step ahead of left');

  for (let i = 0; i < n; i++) {
    right = list.next(right as string);
    gap++;
    list.pointer('right', right);
    if (right !== null) list.mark(right, 'active');
    vars.set(gapName, gap).mark(gapName, 'active');
    yield v.frame(7, right === null
      ? `right steps past the tail to null, now ${gap} steps ahead of left`
      : `right steps ahead to ${show(right)}, now ${gap} steps ahead of left`);
  }

  yield v.frame(9, right === null
    ? `right is already null, ${gap} steps ahead, so left stays on the placeholder: the node to remove is the head itself`
    : `right is n + 1 = ${gap} steps ahead of left. Slide both together: when right falls off the end, left is just before the target`,
  'insight');
  while (right !== null) {
    left = list.next(left) as string;
    list.pointer('left', left).mark(left, 'active');
    yield v.frame(10, `left steps to ${show(left)}`);
    right = list.next(right);
    list.pointer('right', right);
    if (right !== null) list.mark(right, 'active');
    yield v.frame(11, right === null ? 'right steps off the tail to null' : `right steps to ${show(right)}, the gap stays ${gap}`);
    if (right === null) {
      yield v.frame(9, `right is null, so left (${show(left)}) sits just before the ${ordinal(n)} node from the end`);
    }
  }

  const target = list.next(left) as string;
  const after = list.next(target);
  const col = ids.indexOf(target) + 1;
  list.setNext(left, after).move(target, { row: 1, col }).keep(target, 'bad');
  if (after !== null) list.mark(after, 'active');
  yield v.frame(13, `left.next skips ${show(target)} and goes straight to ${show(after)}. Nothing points at ${show(target)} anymore`);

  const result: number[] = [];
  for (let id = list.next(dummy); id !== null; id = list.next(id)) {
    result.push(list.value(id) as number);
    list.keep(id, 'found');
  }
  list.keep(dummy, 'muted');
  yield v.frame(14, result.length === 0
    ? 'Return dummy.next, which is null: the list is now empty'
    : left === dummy
      ? `Return dummy.next, the new head: ${result.join(' → ')}`
      : `Return dummy.next: ${result.join(' → ')}`);
  return result;
};

export default trace;
