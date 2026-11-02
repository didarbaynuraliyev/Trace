import type { Frame, TraceFn } from '@viz';

const LIMIT = 1500;

const trace: TraceFn<{ lists: number[][] }> = function* ({ lists }, v) {
  const list = v.linked('input lists → relinked bottom row');
  const arr = v.array('nodes', [] as number[]);
  const vars = v.vars();

  let frames = 0;
  const emit = function* (line: number, note: string): Generator<Frame, void, void> {
    if (frames < LIMIT) {
      frames++;
      yield v.frame(line, note);
    }
  };

  const rows: string[][] = lists.map((vals, r) => {
    const ids = vals.map((val, c) => list.add(val, { row: r, col: c }));
    ids.forEach((id, c) => list.setNext(id, ids[c + 1] ?? null));
    return ids;
  });

  const nodeIds: string[] = [];
  vars.set('nodes stored', 0);
  yield* emit(3, 'Create an ArrayList to gather every node across all k lists');

  for (let r = 0; r < rows.length; r++) {
    let curr: string | null = rows[r][0] ?? null;
    list.pointer('curr', curr);
    while (curr !== null) {
      const val = list.value(curr) as number;
      nodeIds.push(curr);
      arr.push(val).mark(nodeIds.length - 1, 'active');
      list.mark(curr, 'active');
      vars.set('nodes stored', nodeIds.length).mark('nodes stored', 'active');
      yield* emit(6, `Collect ${val} from list #${r} (${nodeIds.length} stored)`);
      curr = list.next(curr);
      list.pointer('curr', curr);
    }
  }
  list.pointer('curr', null);

  if (nodeIds.length === 0) {
    yield* emit(9, 'nodes is empty: return null');
    return [];
  }

  nodeIds.sort((a, b) => (list.value(a) as number) - (list.value(b) as number));
  const sortedVals = nodeIds.map((id) => list.value(id) as number);
  arr.setAll(sortedVals);
  for (let i = 0; i < sortedVals.length; i++) arr.mark(i, 'bad');
  vars.mark('nodes stored', 'bad');
  yield* emit(
    12,
    `Sort all N = ${nodeIds.length} nodes in O(N log N), throwing away the fact that each individual list was already sorted`,
  );

  const outRow = rows.length;
  for (let i = 0; i < nodeIds.length - 1; i++) {
    arr.pointer('i', i).mark(i, 'active');
    list.move(nodeIds[i], { row: outRow, col: i }).setNext(nodeIds[i], nodeIds[i + 1]).mark(nodeIds[i], 'active');
    yield* emit(14, `Link nodes[${i}] (${sortedVals[i]}) → nodes[${i + 1}] (${sortedVals[i + 1]})`);
  }

  const last = nodeIds.length - 1;
  list.move(nodeIds[last], { row: outRow, col: last }).setNext(nodeIds[last], null).mark(nodeIds[last], 'active');
  yield* emit(16, `Cap tail next = null on ${sortedVals[last]}`);

  arr.pointer('i', null);
  nodeIds.forEach((id) => list.keep(id, 'found'));
  yield v.frame(17, `Return nodes[0]: ${sortedVals.join(' → ')} (held ${nodeIds.length} references in memory)`);
  return sortedVals;
};

export default trace;
