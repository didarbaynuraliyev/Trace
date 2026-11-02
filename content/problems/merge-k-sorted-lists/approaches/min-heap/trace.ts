import type { TraceFn } from '@viz';

type Entry = { id: string; val: number; list: number };

const letter = (i: number) => (i < 26 ? String.fromCharCode(65 + i) : `L${i}`);

function offer(heap: Entry[], e: Entry) {
  let k = heap.length;
  heap.push(e);
  while (k > 0) {
    const parent = (k - 1) >>> 1;
    if (e.val >= heap[parent].val) break;
    heap[k] = heap[parent];
    k = parent;
  }
  heap[k] = e;
}

function poll(heap: Entry[]): Entry {
  const top = heap[0];
  const x = heap.pop() as Entry;
  const n = heap.length;
  if (n === 0) return top;
  let k = 0;
  const half = n >>> 1;
  while (k < half) {
    let child = 2 * k + 1;
    let c = heap[child];
    const right = child + 1;
    if (right < n && c.val > heap[right].val) c = heap[(child = right)];
    if (x.val <= c.val) break;
    heap[k] = c;
    k = child;
  }
  heap[k] = x;
  return top;
}

const trace: TraceFn<{ lists: number[][] }> = function* ({ lists }, v) {
  const names = lists.map((_, i) => letter(i));
  const filled = lists.map((l, i) => (l.length ? i : -1)).filter((i) => i >= 0);
  const list = v.linked(
    lists.length ? `lists ${names.join(', ')} (one row each) → merged list (bottom row)` : 'merged list',
  );
  const ids: string[][] = lists.map(() => []);
  filled.forEach((i, row) => {
    ids[i] = list.chain(lists[i], row);
    list.pointer(names[i], ids[i][0]);
  });
  const owner = new Map<string, number>();
  ids.forEach((row, i) => row.forEach((id) => owner.set(id, i)));
  const tree = v.tree('min-heap  (front node of each list)');
  const vars = v.vars();
  const heap: Entry[] = [];
  const label = (e: Entry) => `${e.val}·${names[e.list]}`;
  const draw = () => tree.setLevelOrder(heap.map(label));

  yield v.frame(3, lists.length ? 'The heap will hold the front node of every list, so its top is always the smallest value not merged yet' : 'There are no lists at all');

  for (let i = 0; i < lists.length; i++) {
    if (lists[i].length === 0) {
      yield v.frame(5, `List ${names[i]} is empty, so it has nothing to offer`);
      continue;
    }
    const e = { id: ids[i][0], val: lists[i][0], list: i };
    offer(heap, e);
    const drawn = draw();
    tree.mark(drawn[heap.indexOf(e)], 'active');
    list.mark(e.id, 'active');
    yield v.frame(6, `List ${names[i]} starts with ${e.val}: put its head in the heap`);
  }

  const mergedRow = filled.length;
  const dummy = list.add('dummy', { row: mergedRow, col: 0 });
  let tail = dummy;
  list.pointer('tail', tail);
  yield v.frame(10, 'A dummy node anchors the merged list, and tail marks its end');

  let count = 0;
  let labelled = false;
  let warned = false;
  const out: number[] = [];
  while (heap.length > 0) {
    const top = heap[0];
    tree.mark(tree.root as string, 'found');
    list.mark(top.id, 'found');
    yield v.frame(
      12,
      heap.length === 1
        ? `Only list ${names[top.list]} is left in the heap: take ${top.val}`
        : count === 0
          ? `The top of the heap, ${top.val} from list ${names[top.list]}, is the smallest front, so it is the smallest value left anywhere`
          : `The smallest front is now ${top.val} from list ${names[top.list]}`,
    );

    const node = poll(heap);
    draw();
    count++;
    list.setNext(tail, node.id).move(node.id, { row: mergedRow, col: count });
    tail = node.id;
    out.push(node.val);
    list.pointer('tail', tail).keep(node.id, 'done').mark(node.id, 'active');
    vars.set('merged', count);
    const next = list.next(node.id);
    list.pointer(names[node.list], next);
    const stale: boolean = next !== null && !warned;
    warned ||= stale;
    yield v.frame(
      14,
      stale
        ? `Link ${node.val} after tail and move tail onto it. Its old next arrow still points into list ${names[node.list]}; the next link overwrites it.`
        : `Link ${node.val} after tail and move tail onto it`,
    );

    if (next !== null) {
      const e = { id: next, val: list.value(next) as number, list: owner.get(next) as number };
      offer(heap, e);
      const drawn = draw();
      tree.mark(drawn[heap.indexOf(e)], 'active');
      list.mark(next, 'active');
      const insight = !labelled;
      labelled = true;
      yield v.frame(
        16,
        insight
          ? `${e.val}, the next node of list ${names[e.list]}, takes its place in the heap. The heap never holds more than one node per list.`
          : `${e.val}, the next node of list ${names[e.list]}, takes its place in the heap`,
        insight ? 'insight' : undefined,
      );
    } else {
      yield v.frame(15, `List ${names[node.list]} is used up, so the heap just shrinks`);
    }
  }

  list.pointer('tail', null).mark(dummy, 'muted');
  for (const id of list.ids) if (id !== dummy) list.keep(id, 'found');
  yield v.frame(19, out.length ? `The heap is empty. Return dummy.next: ${out.join(' → ')}` : 'The heap is empty, so dummy.next is null: return an empty list');
  return out;
};

export default trace;
