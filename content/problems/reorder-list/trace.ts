import type { LinkedHandle, TraceFn } from '@viz';

function chainFrom(list: LinkedHandle, from: string | null): string[] {
  const out: string[] = [];
  for (let id = from; id !== null; id = list.next(id)) out.push(id);
  return out;
}

const trace: TraceFn<{ head: number[] }> = function* ({ head }, v) {
  const list = v.linked('list (the cut-off second half drops to the bottom row)');
  const ids = list.chain(head);
  const show = (id: string | null) => (id === null ? 'null' : String(list.value(id)));
  const text = (from: string | null) => chainFrom(list, from).map(show).join(' → ');

  let slow = ids[0];
  list.pointer('slow', slow);
  yield v.frame(3, 'Step 1: find the middle. slow starts at the head');
  let fast = list.next(slow);
  list.pointer('fast', fast);
  yield v.frame(4, fast === null
    ? 'fast starts one node ahead, but there is none: a single node'
    : 'fast starts one node ahead, so for an even length slow stops at the end of the first half');
  while (fast !== null && list.next(fast) !== null) {
    slow = list.next(slow) as string;
    list.pointer('slow', slow).mark(slow, 'active');
    yield v.frame(6, `slow takes one step to ${show(slow)}`);
    fast = list.next(list.next(fast) as string);
    list.pointer('fast', fast);
    if (fast !== null) list.mark(fast, 'active');
    yield v.frame(7, fast === null ? 'fast takes two steps and runs off the end' : `fast takes two steps to ${show(fast)}`);
  }
  list.mark(slow, 'active');
  yield v.frame(5, `fast can't take two more steps, so slow (${show(slow)}) is the last node of the first half`);

  let second = list.next(slow);
  list.pointer('fast', null).pointer('second', second);
  yield v.frame(9, second === null
    ? 'Nothing comes after slow, so there is no second half'
    : `Step 2: the second half starts right after slow, at ${show(second)}`);
  list.setNext(slow, null).mark(slow, 'active');
  chainFrom(list, second).forEach((id, col) => list.move(id, { row: 1, col }));
  yield v.frame(10, second === null
    ? 'slow.next is already null'
    : 'Cut after slow: now there are two separate lists, the first half on top and the second half below');

  let prev: string | null = null;
  list.pointer('slow', null);
  yield v.frame(11, 'Reverse the second half so its last node comes first. prev starts as null');
  while (second !== null) {
    const next = list.next(second);
    list.pointer('next', next);
    yield v.frame(13, `Bookmark next = ${show(next)} before touching the arrow`);
    list.setNext(second, prev).mark(second, 'active');
    yield v.frame(14, prev === null
      ? `Flip: ${show(second)} now points to null, because it will be the last node of the reversed half`
      : `Flip: ${show(second)} now points back to ${show(prev)}`);
    prev = second;
    second = next;
    list.pointer('prev', prev).pointer('second', second).pointer('next', null);
    yield v.frame(16, second === null
      ? `prev moves to ${show(prev)} and second runs off the end`
      : `prev moves to ${show(prev)}, second moves to ${show(second)}`);
  }
  yield v.frame(12, prev === null
    ? 'second is null, so there is nothing to reverse'
    : `second is null: the second half is reversed and starts at prev = ${show(prev)}`);

  let first: string | null = ids[0];
  list.pointer('first', first);
  yield v.frame(18, 'Step 3: weave the two halves together. first starts at the head');
  second = prev;
  chainFrom(list, second).forEach((id, col) => list.move(id, { row: 1, col }));
  list.pointer('prev', null).pointer('second', second);
  yield v.frame(19, second === null
    ? 'second = prev = null: nothing to weave in'
    : `second = prev. Redrawn in reading order, the bottom row is ${text(second)}: the back of the list, last node first`,
  'insight');

  while (second !== null) {
    const current = first as string;
    const nextFirst = list.next(current);
    const nextSecond = list.next(second);
    list.pointer('nextFirst', nextFirst).pointer('nextSecond', nextSecond);
    yield v.frame(22, `Bookmark what follows each one: ${show(nextFirst)} on top, ${show(nextSecond)} below`);
    list.setNext(current, second).mark(second, 'active');
    yield v.frame(23, `${show(current)} now points down to ${show(second)}`);
    list.setNext(second, nextFirst).mark(nextFirst ?? second, 'active');
    yield v.frame(24, nextFirst === null
      ? `${show(second)} points to null: it is the new tail`
      : `${show(second)} points back up to ${show(nextFirst)}, slotting it between two top nodes`);
    list.keep([current, second], 'done');
    first = nextFirst;
    second = nextSecond;
    list.pointer('first', first).pointer('second', second).pointer('nextFirst', null).pointer('nextSecond', null);
    yield v.frame(26, second === null
      ? 'second runs out: every node from the back has been woven in'
      : `Move on: first = ${show(first)}, second = ${show(second)}`);
  }
  yield v.frame(20, 'second is null, so the weaving is done');

  const order = chainFrom(list, ids[0]);
  order.forEach((id, col) => list.move(id, { row: 0, col }).keep(id, 'found'));
  list.pointer('first', null);
  yield v.frame(28, `Reading from head: ${text(ids[0])} (redrawn in the new order)`);
  return order.map((id) => list.value(id) as number);
};

export default trace;
