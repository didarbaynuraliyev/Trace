import type { MapHandle, TraceFn } from '@viz';

function locate(keys: number[], target: number): { steps: number; index: number; found: boolean } {
  let lo = 0;
  let hi = keys.length - 1;
  let steps = 0;
  while (lo <= hi) {
    const mid = (lo + hi) >> 1;
    steps++;
    if (keys[mid] === target) return { steps, index: mid, found: true };
    if (keys[mid] < target) lo = mid + 1;
    else hi = mid - 1;
  }
  return { steps, index: lo, found: false };
}

function redraw(view: MapHandle, keys: number[], lists: Map<number, number[]>) {
  view.clear();
  for (const column of keys) view.set(column, [...lists.get(column)!]);
}

const trace: TraceFn<{ root: (number | null)[] }> = function* ({ root }, v) {
  const tree = v.tree('tree', root);
  const queue = v.queue('queue  (value @ column)');
  const vars = v.vars();
  const byColumn = v.map('byColumn  (TreeMap, kept sorted by column)');
  const lists = new Map<number, number[]>();
  const keys: number[] = [];
  let comparisons = 0;
  vars.set('key comparisons ≈', 0);
  yield v.frame(6, 'A TreeMap keeps its keys sorted, so the columns will come out from left to right on their own');
  if (tree.root !== null) {
    queue.push(`${tree.value(tree.root)} @ 0`);
    tree.mark(tree.root, 'active');
    yield v.frame(9, `Start the breadth-first walk with the root ${tree.value(tree.root)} in column 0`);
  }
  const pending: [string, number][] = tree.root === null ? [] : [[tree.root, 0]];

  while (pending.length) {
    const [id, column] = pending.shift()!;
    queue.shift();
    const value = tree.value(id) as number;
    tree.pointer('node', id).mark(id, 'active');
    vars.set('column', column);
    yield v.frame(12, `Take ${value} from the front of the queue: column ${column}`);

    const { steps: cost, index, found } = locate(keys, column);
    const known = keys.length;
    comparisons += cost;
    const list = lists.get(column) ?? [];
    list.push(value);
    lists.set(column, list);
    if (found) {
      byColumn.set(column, [...list]);
    } else {
      keys.splice(index, 0, column);
      redraw(byColumn, keys, lists);
    }
    byColumn.mark(column, 'found');
    tree.keep(id, 'done');
    vars.set('key comparisons ≈', comparisons).mark('key comparisons ≈', 'bad');
    yield v.frame(
      15,
      known === 0
        ? `The map is empty, so column ${column} becomes its first key`
        : `Finding column ${column} among ${known} sorted key${known === 1 ? '' : 's'} takes about ${cost} comparison${cost === 1 ? '' : 's'}${found ? '' : ', then a new key is inserted in order'}. Append ${value}`,
    );

    const children: [string | null, string, number, number][] = [
      [tree.left(id), 'left', column - 1, 17],
      [tree.right(id), 'right', column + 1, 20],
    ];
    for (const [child, side, childColumn, line] of children) {
      if (child === null) continue;
      pending.push([child, childColumn]);
      queue.push(`${tree.value(child)} @ ${childColumn}`);
      queue.mark(queue.length - 1, 'compare');
      tree.mark(child, 'compare');
      yield v.frame(line, `${value}'s ${side} child ${tree.value(child)} goes to the back of the queue with column ${childColumn}`);
    }
  }

  tree.pointer('node', null);
  const result = keys.map((column) => lists.get(column)!);
  for (const column of keys) byColumn.mark(column, 'found');
  yield v.frame(
    23,
    result.length === 0
      ? 'The tree is empty, so the map is empty: return an empty list'
      : `The map's values are already in column order: return them. Keeping that order cost about ${comparisons} key comparisons, where a hash map plus the leftmost column needs none`,
  );
  return result;
};

export default trace;
