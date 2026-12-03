import type { TraceFn } from '@viz';

const trace: TraceFn<{ root: (number | null)[] }> = function* ({ root }, v) {
  const tree = v.tree('tree', root);
  const queue = v.queue('queue  (value @ column)');
  const vars = v.vars();
  const byColumn = v.map('byColumn  (column → values, top to bottom)');
  const output = v.map('result  (columns from left to right)');
  const result: number[][] = [];
  yield v.frame(6, 'Give every node a column: the root is column 0, a step to a left child subtracts 1 and a step to a right child adds 1');
  if (tree.root === null) {
    yield v.frame(8, 'The tree is empty, so there are no columns: return an empty list');
    return result;
  }

  const pending: [string, number][] = [[tree.root, 0]];
  const lists = new Map<number, number[]>();
  let leftmost = 0;
  queue.push(`${tree.value(tree.root)} @ 0`);
  vars.set('leftmost', 0);
  tree.mark(tree.root, 'active');
  yield v.frame(12, `Start a breadth-first walk with the root ${tree.value(tree.root)} in column 0. It visits the tree row by row, left to right`);

  let labelled = false;
  while (pending.length) {
    const [id, column] = pending.shift()!;
    queue.shift();
    const value = tree.value(id) as number;
    tree.pointer('node', id).mark(id, 'active');
    vars.set('column', column).mark('column', 'active');
    yield v.frame(15, `Take ${value} from the front of the queue. Its column, ${column}, travelled with it`);

    const list = lists.get(column) ?? [];
    const above = [...list];
    list.push(value);
    lists.set(column, list);
    byColumn.set(column, [...list]).mark(column, 'found');
    tree.keep(id, 'done');
    const insight: boolean = !labelled && above.length > 0;
    labelled ||= insight;
    yield v.frame(
      18,
      above.length === 0
        ? `Column ${column} is new: its list starts with ${value}`
        : `Column ${column} already holds [${above.join(', ')}]. The walk finishes a row before it starts the next, so those values are higher up or further left in this row: appending ${value} keeps the order, no sorting needed`,
      insight ? 'insight' : undefined,
    );

    if (column < leftmost) {
      leftmost = column;
      vars.set('leftmost', leftmost).mark('leftmost', 'active');
      yield v.frame(19, `Column ${column} is further left than any column so far: leftmost = ${column}`);
    }

    const children: [string | null, string, number, number][] = [
      [tree.left(id), 'left', column - 1, 21],
      [tree.right(id), 'right', column + 1, 24],
    ];
    for (const [child, side, childColumn, line] of children) {
      if (child === null) continue;
      pending.push([child, childColumn]);
      queue.push(`${tree.value(child)} @ ${childColumn}`);
      queue.mark(queue.length - 1, 'compare');
      tree.mark(child, 'compare');
      yield v.frame(line, `${value}'s ${side} child ${tree.value(child)} joins the back of the queue with column ${column} ${side === 'left' ? '− 1' : '+ 1'} = ${childColumn}`);
    }
  }

  tree.pointer('node', null);
  vars.set('columns', lists.size);
  yield v.frame(
    27,
    `The queue is empty. Columns have no gaps, because the path to any node crosses every column between it and the root. So the ${lists.size} columns run from ${leftmost} to ${leftmost + lists.size - 1}`,
  );
  for (let column = leftmost; column < leftmost + lists.size; column++) {
    const values = lists.get(column)!;
    result.push(values);
    byColumn.keep(column, 'done').mark(column, 'found');
    output.set(column, [...values]).mark(column, 'found');
    vars.set('column', column).mark('column', 'active');
    yield v.frame(28, `Column ${column} comes next from the left: append [${values.join(', ')}]`);
  }
  yield v.frame(30, `Return ${result.length} column${result.length === 1 ? '' : 's'}, read straight out of the map with no sorting`);
  return result;
};

export default trace;
