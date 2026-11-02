import type { Frame, TraceFn } from '@viz';

const LIMIT = 1500;

const trace: TraceFn<{ root: (number | null)[] }> = function* ({ root }, v) {
  const tree = v.tree('tree', root);
  const arr = v.array('values  (in-order list)', []);
  const calls = v.stack('call stack');
  const vars = v.vars();

  const values: number[] = [];
  let frames = 0;

  const emit = function* (line: number, note: string): Generator<Frame, void, void> {
    if (frames < LIMIT) {
      frames++;
      yield v.frame(line, note);
    }
  };

  vars.set('stored values', 0);
  yield* emit(3, 'Create values list to collect the entire in-order traversal before checking order');

  let hadInversion = false;

  function* inorder(id: string | null): Generator<Frame, void, void> {
    if (id === null) return;

    const val = tree.value(id) as number;
    calls.push(`inorder(${val})`).mark(calls.length - 1, 'active');

    yield* inorder(tree.left(id));

    if (values.length > 0 && val <= values[values.length - 1]) {
      hadInversion = true;
    }
    values.push(val);
    arr.push(val).mark(arr.length - 1, hadInversion ? 'bad' : 'active');
    vars.set('stored values', values.length);
    tree.pointer('node', id).keep(id, 'done').mark(id, 'active');
    yield* emit(
      18,
      hadInversion && val > values[values.length - 2]
        ? `Append ${val} to values (still walking the rest of the tree even though an earlier pair was out of order)`
        : `In-order visit ${val}: append to values (size = ${values.length})`,
    );

    yield* inorder(tree.right(id));
    calls.pop();
  }

  yield* inorder(tree.root);
  tree.pointer('node', null);

  for (let i = 1; i < values.length; i++) {
    arr.pointer('i-1', i - 1).pointer('i', i);
    if (values[i] <= values[i - 1]) {
      arr.mark(i - 1, 'bad').mark(i, 'bad').keep(i - 1, 'bad').keep(i, 'bad');
      yield* emit(
        7,
        `values[${i}] = ${values[i]} ≤ values[${i - 1}] = ${values[i - 1]}: not strictly increasing → return false`,
      );
      return false;
    }
    arr.mark(i - 1, 'compare').mark(i, 'active').keep(i - 1, 'found');
    yield* emit(6, `values[${i - 1}] = ${values[i - 1]} < values[${i}] = ${values[i]}: strictly increasing so far`);
  }

  if (values.length > 0) arr.keep(values.length - 1, 'found');
  arr.pointer('i-1', null).pointer('i', null);
  yield v.frame(10, `All ${values.length} in-order values are strictly increasing → return true`);
  return true;
};

export default trace;
