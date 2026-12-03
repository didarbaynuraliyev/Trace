import type { ArrayHandle, Frame, SeqHandle, TraceFn, TreeHandle, Viz } from '@viz';

const DEPTH_LIMIT = 1000;

interface Spot {
  column: number;
  row: number;
  order: number;
  value: number;
}

interface Walk {
  v: Viz;
  tree: TreeHandle;
  records: ArrayHandle;
  calls: SeqHandle;
  spots: Spot[];
}

const describe = (s: Spot) => `c${s.column} r${s.row} #${s.order} → ${s.value}`;

const trace: TraceFn<{ root: (number | null)[] }> = function* ({ root }, v) {
  const tree = v.tree('tree', root);
  const records = v.array('spots  (column, row, order → value)', []);
  const vars = v.vars();
  const calls = v.stack('call stack');
  const output = v.map('result  (column → values)');
  const walk: Walk = { v, tree, records, calls, spots: [] };
  yield v.frame(6, 'First walk the whole tree and write down where each node sits: its column, its row, and the order the walk met it');
  yield* collect(tree.root, 0, 0, walk);
  tree.pointer('node', null);

  const spots = [...walk.spots].sort((a, b) => a.column - b.column || a.row - b.row || a.order - b.order);
  const n = spots.length;
  records.setAll(spots.map(describe));
  const estimate = n < 2 ? 0 : Math.ceil(n * Math.log2(n));
  vars.set('records', n).set('sort comparisons ≈', estimate).mark('sort comparisons ≈', 'bad');
  yield v.frame(
    8,
    n < 2
      ? `With ${n} record${n === 1 ? '' : 's'} there is nothing to sort`
      : `Sort the ${n} records by column, then row, then order: about n·log₂ n ≈ ${estimate} comparisons. The walk met the nodes depth-first, so this sort has to rebuild the top-to-bottom order`,
    'sorted',
  );

  const result: number[][] = [];
  let previous: number | null = null;
  for (let i = 0; i < n; i++) {
    const spot = spots[i];
    records.pointer('spot', i).mark(i, 'active');
    if (spot.column !== previous) {
      result.push([]);
      previous = spot.column;
      output.set(spot.column, []);
      yield v.frame(13, `Column ${spot.column} differs from the previous record's column, so start a new list`);
    }
    result[result.length - 1].push(spot.value);
    output.set(spot.column, [...result[result.length - 1]]).mark(spot.column, 'found');
    records.keep(i, 'done');
    yield v.frame(16, `Append ${spot.value} to column ${spot.column}'s list`);
  }
  records.pointer('spot', null);
  yield v.frame(18, `Return ${result.length} column${result.length === 1 ? '' : 's'}. Correct, but the sort cost O(n log n) on top of the O(n) walk`);
  return result;
};

function* collect(id: string | null, column: number, row: number, w: Walk): Generator<Frame, void, void> {
  if (id === null) return;
  if (w.calls.length >= DEPTH_LIMIT) {
    collectQuietly(id, column, row, w);
    return;
  }
  const { v, tree, records, calls, spots } = w;
  const value = tree.value(id) as number;
  calls.push(`collect(${value}, column ${column}, row ${row})`);
  const spot = { column, row, order: spots.length, value };
  spots.push(spot);
  records.push(describe(spot)).mark(records.length - 1, 'found');
  tree.pointer('node', id).keep(id, 'done').mark(id, 'active');
  yield v.frame(25, `Record ${value}: column ${column}, row ${row}, met as number ${spot.order}`);
  yield* collect(tree.left(id), column - 1, row + 1, w);
  yield* collect(tree.right(id), column + 1, row + 1, w);
  calls.pop();
}

function collectQuietly(start: string, column: number, row: number, w: Walk) {
  const { tree, records, spots } = w;
  const stack: [string, number, number][] = [[start, column, row]];
  while (stack.length) {
    const [id, c, r] = stack.pop()!;
    const spot = { column: c, row: r, order: spots.length, value: tree.value(id) as number };
    spots.push(spot);
    records.push(describe(spot));
    tree.keep(id, 'done');
    const right = tree.right(id);
    const left = tree.left(id);
    if (right !== null) stack.push([right, c + 1, r + 1]);
    if (left !== null) stack.push([left, c - 1, r + 1]);
  }
}

export default trace;
