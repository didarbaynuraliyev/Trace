import type { Frame, TraceFn, TreeHandle, Viz } from '@viz';

interface Ctx {
  heap: number[];
  tree: TreeHandle;
  v: Viz;
}

const node = (i: number) => `t${i}`;

const trace: TraceFn<{ stones: number[] }> = function* ({ stones }, v) {
  const arr = v.array('stones', stones);
  const tree = v.tree('max-heap  (heaviest stone on top)');
  const vars = v.vars();
  const ctx: Ctx = { heap: [], tree, v };
  const { heap } = ctx;
  let labelled = false;

  yield v.frame(3, 'Every round needs the two heaviest stones. A max-heap keeps the heaviest at its root at all times.');
  for (let i = 0; i < stones.length; i++) {
    arr.pointer('stone', i).mark(i, 'active');
    yield* push(ctx, stones[i], 5, heap.length === 0 ? `The heap is empty, so ${stones[i]} becomes the root` : `Stone ${stones[i]} takes the next free slot at the bottom`);
    arr.keep(i, 'done');
  }
  arr.pointer('stone', null);

  for (;;) {
    if (heap.length <= 1) {
      yield v.frame(7, heap.length === 1 ? 'Only one stone is left, so the game is over' : 'No stones are left, so the game is over');
      break;
    }
    tree.mark([node(0), node(1), node(2)].slice(0, Math.min(3, heap.length)), 'compare');
    yield v.frame(7, `${heap.length} stones left. The two heaviest are the root and the larger of its children.`);
    const heaviest = yield* pop(ctx, 8, 'heaviest');
    vars.set('heaviest', heaviest).mark('heaviest', 'active');
    yield v.frame(8, `heaviest = ${heaviest}`);
    const second = yield* pop(ctx, 9, 'second heaviest');
    vars.set('second', second).mark('second', 'active');
    yield v.frame(9, `second = ${second}. Nothing left in the heap is heavier than either of them.`);
    if (heaviest !== second) {
      vars.mark('heaviest', 'compare').mark('second', 'compare');
      yield v.frame(10, `${heaviest} ≠ ${second}: the ${second} breaks and the ${heaviest} shrinks to ${heaviest} - ${second} = ${heaviest - second}`);
      const insight = !labelled;
      labelled = true;
      yield* push(
        ctx,
        heaviest - second,
        11,
        `The leftover ${heaviest - second} goes back into the heap like any new stone. The heap reorders itself in O(log n), so the next two heaviest are ready at the top.`,
        insight ? 'insight' : undefined,
      );
    } else {
      vars.mark('heaviest', 'bad').mark('second', 'bad');
      yield v.frame(10, `Both weigh ${heaviest}: they destroy each other and nothing goes back`);
    }
  }

  const result = heap.length === 0 ? 0 : heap[0];
  if (heap.length) tree.mark(node(0), 'found');
  vars.set('result', result).mark('result', 'found');
  yield v.frame(14, heap.length ? `The last stone weighs ${result}` : 'The heap is empty, so return 0');
  return result;
};

function* push(c: Ctx, value: number, line: number, note: string, label?: string): Generator<Frame, void, void> {
  const { heap, tree, v } = c;
  heap.push(value);
  tree.setLevelOrder(heap);
  tree.mark(node(heap.length - 1), 'active');
  yield v.frame(line, note, label);
  let i = heap.length - 1;
  let moved = false;
  while (i > 0) {
    const parent = (i - 1) >> 1;
    tree.mark(node(i), 'active').mark(node(parent), 'compare');
    if (heap[parent] >= heap[i]) {
      yield v.frame(line, `${heap[i]} ≤ its parent ${heap[parent]}, so the heap order holds and it stays here`);
      return;
    }
    yield v.frame(line, `${heap[i]} > its parent ${heap[parent]}: heavier stones sit higher in a max-heap, so swap them`);
    [heap[i], heap[parent]] = [heap[parent], heap[i]];
    tree.setLevelOrder(heap);
    i = parent;
    moved = true;
  }
  if (moved) {
    tree.mark(node(0), 'active');
    yield v.frame(line, `${heap[0]} rises to the root: it is now the heaviest stone`);
  }
}

function* pop(c: Ctx, line: number, role: string): Generator<Frame, number, void> {
  const { heap, tree, v } = c;
  const top = heap[0];
  tree.mark(node(0), 'found');
  yield v.frame(line, `The root ${top} is the ${role} stone, so take it out`);
  const last = heap.pop()!;
  if (heap.length === 0) {
    tree.setLevelOrder(heap);
    return top;
  }
  heap[0] = last;
  tree.setLevelOrder(heap);
  tree.mark(node(0), 'active');
  if (heap.length === 1) {
    yield v.frame(line, `${last} is the only stone left in the heap, so it becomes the root`);
    return top;
  }
  yield v.frame(line, `Move the last stone ${last} into the empty root and let it sink to its place`);
  let i = 0;
  for (;;) {
    const left = 2 * i + 1;
    const right = left + 1;
    if (left >= heap.length) break;
    const child = right < heap.length && heap[right] > heap[left] ? right : left;
    tree.mark(node(i), 'active').mark(node(child), 'compare');
    if (heap[i] >= heap[child]) {
      yield v.frame(line, `${heap[i]} ≥ its larger child ${heap[child]}: the heap is in order again`);
      return top;
    }
    yield v.frame(line, `${heap[i]} < its larger child ${heap[child]}, so swap them: the heavier stone must sit above`);
    [heap[i], heap[child]] = [heap[child], heap[i]];
    tree.setLevelOrder(heap);
    i = child;
  }
  tree.mark(node(i), 'active');
  yield v.frame(line, `${heap[i]} has reached the bottom: the heap is in order again`);
  return top;
}

export default trace;
