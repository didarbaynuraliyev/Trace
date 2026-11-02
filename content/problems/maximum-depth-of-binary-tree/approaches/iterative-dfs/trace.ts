import type { Frame, TraceFn } from '@viz';

const LIMIT = 1500;

const trace: TraceFn<{ root: (number | null)[] }> = function* ({ root }, v) {
  const tree = v.tree('tree', root);
  const stack = v.stack('stack  (node @ depth)');
  const vars = v.vars();

  let frames = 0;
  const emit = function* (line: number, note: string): Generator<Frame, void, void> {
    if (frames < LIMIT) {
      frames++;
      yield v.frame(line, note);
    }
  };

  vars.set('best', 0);
  if (tree.root === null) {
    yield* emit(3, 'Check whether root is null');
    yield v.frame(4, 'root is null: return 0');
    return 0;
  }

  const work: { id: string; d: number }[] = [{ id: tree.root, d: 1 }];
  stack.push(`${tree.value(tree.root)} @ d=1`).mark(0, 'active');
  let best = 0;
  yield* emit(9, `Push root (${tree.value(tree.root)}) with depth 1 onto explicit stacks`);

  while (work.length > 0) {
    const { id, d } = work.pop()!;
    stack.pop();
    const val = tree.value(id);
    tree.pointer('node', id).mark(id, 'active').keep(id, 'done');
    if (d > best) best = d;
    vars.set('d', d).set('best', best).mark('best', 'active');
    yield* emit(14, `Pop ${val} at depth ${d}: best = max(best, ${d}) = ${best}`);

    const r = tree.right(id);
    const l = tree.left(id);
    if (r !== null) {
      work.push({ id: r, d: d + 1 });
      stack.push(`${tree.value(r)} @ d=${d + 1}`).mark(stack.length - 1, 'active');
    }
    if (l !== null) {
      work.push({ id: l, d: d + 1 });
      stack.push(`${tree.value(l)} @ d=${d + 1}`).mark(stack.length - 1, 'active');
    }
    if (l !== null || r !== null) {
      yield* emit(21, `Push children of ${val} at depth ${d + 1}`);
    }
  }

  tree.pointer('node', null);
  vars.mark('best', 'found');
  yield v.frame(24, `Stacks empty: return best = ${best}`);
  return best;
};

export default trace;
