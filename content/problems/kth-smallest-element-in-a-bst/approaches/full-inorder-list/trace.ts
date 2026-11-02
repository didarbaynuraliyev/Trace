import type { Frame, TraceFn } from '@viz';

const LIMIT = 1500;

const trace: TraceFn<{ root: (number | null)[]; k: number }> = function* ({ root, k }, v) {
  const tree = v.tree('tree', root);
  const arr = v.array('values  (full in-order)', []);
  const calls = v.stack('call stack');
  const vars = v.vars();

  const values: number[] = [];
  let extraAfterK = 0;
  let frames = 0;

  const emit = function* (line: number, note: string): Generator<Frame, void, void> {
    if (frames < LIMIT) {
      frames++;
      yield v.frame(line, note);
    }
  };

  vars.set('k', k).set('visited', 0).set('extra after k', 0);
  yield* emit(3, `k = ${k}: build the entire in-order list before reading index ${k - 1}`);

  function* inorder(id: string | null): Generator<Frame, void, void> {
    if (id === null) return;
    const val = tree.value(id) as number;
    calls.push(`inorder(${val})`).mark(calls.length - 1, 'active');

    yield* inorder(tree.left(id));

    values.push(val);
    const idx = values.length - 1;
    vars.set('visited', values.length);

    if (values.length === k) {
      arr.push(val).keep(idx, 'found').mark(idx, 'found');
      tree.pointer('node', id).keep(id, 'found').mark(id, 'found');
      yield* emit(13, `In-order #${k} is ${val}—the answer is already at values[${k - 1}], yet recursion keeps going`);
    } else if (values.length > k) {
      extraAfterK++;
      vars.set('extra after k', extraAfterK).mark('extra after k', 'bad');
      arr.push(val).keep(idx, 'bad').mark(idx, 'bad');
      tree.pointer('node', id).keep(id, 'bad').mark(id, 'bad');
      yield* emit(13, `Wasted visit: append ${val} at index ${idx} after the ${k}-th element was already found`);
    } else {
      arr.push(val).keep(idx, 'done').mark(idx, 'active');
      tree.pointer('node', id).keep(id, 'done').mark(id, 'active');
      yield* emit(13, `In-order #${values.length}: append ${val} to values`);
    }

    yield* inorder(tree.right(id));
    calls.pop();
  }

  yield* inorder(tree.root);
  tree.pointer('node', null);
  const ans = values[k - 1];
  arr.pointer('k-1', k - 1).mark(k - 1, 'found');
  yield v.frame(
    5,
    extraAfterK > 0
      ? `Return values[${k - 1}] = ${ans} (${extraAfterK} extra node${extraAfterK === 1 ? '' : 's'} visited and stored after #${k})`
      : `Return values[${k - 1}] = ${ans} (all ${values.length} nodes stored in an O(n) list)`,
  );
  return ans;
};

export default trace;
