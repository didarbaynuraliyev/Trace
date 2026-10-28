import type { TraceFn } from '@viz';

const trace: TraceFn<{ head: number[]; pos: number }> = function* ({ head, pos }, v) {
  const list = v.linked('list');
  const ids = list.chain(head);
  if (pos >= 0 && ids.length) list.setNext(ids[ids.length - 1], ids[pos]);
  const vars = v.vars();
  const index = new Map(ids.map((id, i) => [id, i]));
  const loop = pos >= 0 ? ids.length - pos : 0;
  const inLoop = (id: string | null) => id !== null && pos >= 0 && (index.get(id) as number) >= pos;
  const show = (id: string | null) => (id === null ? 'null' : String(list.value(id)));

  let slow: string | null = ids[0] ?? null;
  list.pointer('slow', slow);
  yield v.frame(3, slow === null
    ? 'The list is empty, so slow starts as null'
    : 'slow starts at the head and will move one node per step');
  let fast: string | null = ids[0] ?? null;
  list.pointer('fast', fast);
  vars.set('steps', 0);
  yield v.frame(4, fast === null
    ? 'fast is null too'
    : 'fast starts at the head as well, but will move two nodes per step');

  let steps = 0;
  let labelled = false;
  for (;;) {
    if (fast === null || list.next(fast) === null) {
      yield v.frame(5, fast === null
        ? 'fast is null: the walk reached the end of the list'
        : `fast.next is null: ${show(fast)} is the last node, so the list ends`);
      break;
    }
    if (steps === 0) yield v.frame(5, 'fast and fast.next both exist, so fast can take two steps');

    slow = list.next(slow as string);
    list.pointer('slow', slow).mark(slow as string, 'active');
    vars.set('steps', ++steps);
    yield v.frame(6, slow === fast
      ? `slow takes one step to ${show(slow)}. fast hasn't moved yet, so sharing a node now proves nothing`
      : `slow takes one step to ${show(slow)}`);

    fast = list.next(list.next(fast) as string);
    list.pointer('fast', fast);
    if (fast !== null) list.mark(fast, 'active');
    yield v.frame(7, fast === null ? 'fast takes two steps and falls off the end' : `fast takes two steps to ${show(fast)}`);

    if (slow === fast) {
      list.keep(slow as string, 'found');
      vars.set('gap (fast → slow)', 0).mark('gap (fast → slow)', 'found');
      yield v.frame(8, `slow == fast: fast has lapped slow inside the loop, so the list has a cycle`);
      yield v.frame(9, 'Return true');
      return true;
    }
    list.mark(slow as string, 'compare');
    if (fast !== null) list.mark(fast, 'compare');
    if (inLoop(slow) && inLoop(fast)) {
      const gap = ((((index.get(slow as string) as number) - (index.get(fast as string) as number)) % loop) + loop) % loop;
      vars.set('gap (fast → slow)', gap).mark('gap (fast → slow)', 'active');
      yield v.frame(8, labelled
        ? `Not the same node. fast is now ${gap} behind slow: it closes one node per step, so it can't jump over slow`
        : `Both are inside the loop now. fast is ${gap} node${gap === 1 ? '' : 's'} behind slow and gains exactly one node per step`,
      labelled ? undefined : 'insight');
      labelled = true;
    } else {
      yield v.frame(8, fast === null
        ? 'fast is null, so it cannot be the same node as slow'
        : 'Different nodes, so keep walking. If the list has an end, fast will reach it first');
    }
  }

  yield v.frame(12, 'Return false: a list that reaches null cannot loop');
  return false;
};

export default trace;
