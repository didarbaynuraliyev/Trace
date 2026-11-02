import type { Frame, TraceFn } from '@viz';

const LIMIT = 1500;

const trace: TraceFn<{ root: (number | null)[]; k: number }> = function* ({ root, k }, v) {
  const tree = v.tree('tree', root);
  const arr = v.array('values', []);
  const vars = v.vars();

  const values: number[] = [];
  let frames = 0;

  const emit = function* (line: number, note: string): Generator<Frame, void, void> {
    if (frames < LIMIT) {
      frames++;
      yield v.frame(line, note);
    }
  };

  vars.set('k', k).set('collected', 0);
  yield* emit(3, `k = ${k}: ignore BST ordering, collect all ${tree.ids.length} values in preorder, and sort`);

  function* collect(id: string | null): Generator<Frame, void, void> {
    if (id === null) return;
    const val = tree.value(id) as number;
    values.push(val);
    arr.push(val).mark(arr.length - 1, 'active');
    vars.set('collected', values.length);
    tree.pointer('node', id).keep(id, 'done').mark(id, 'active');
    yield* emit(13, `Preorder collect ${val} into values (collected ${values.length} of ${tree.ids.length})`);
    yield* collect(tree.left(id));
    yield* collect(tree.right(id));
  }

  yield* collect(tree.root);
  tree.pointer('node', null);

  const n = values.length;
  let sortMoves = 0;
  for (let i = 1; i < n; i++) {
    const key = values[i];
    let j = i - 1;
    if (values[j] > key) {
      while (j >= 0 && values[j] > key) {
        values[j + 1] = values[j];
        sortMoves++;
        j--;
      }
      values[j + 1] = key;
      arr.setAll([...values]).mark(j + 1, 'bad');
      vars.set('sort shifts', sortMoves).mark('sort shifts', 'bad');
      yield* emit(
        5,
        `Collections.sort(values): TimSort inserts ${key} at index ${j + 1} (O(n log n) in general, ignoring the BST structure)`,
      );
    }
  }

  if (sortMoves === 0) {
    values.sort((a, b) => a - b);
    arr.setAll([...values]);
    yield* emit(5, `Collections.sort(values): verify order across all ${n} elements (O(n log n) work in general)`);
  }

  const ans = values[k - 1];
  arr.pointer('k-1', k - 1).keep(k - 1, 'found').mark(k - 1, 'found');
  for (let i = k; i < n; i++) arr.keep(i, 'bad');
  yield v.frame(
    6,
    `Return values[${k - 1}] = ${ans} (visited and sorted all ${n} nodes even though k = ${k})`,
  );
  return ans;
};

export default trace;
