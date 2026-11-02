import type { Frame, TraceFn } from '@viz';

const LIMIT = 1500;

const trace: TraceFn<{ root: (number | null)[] }> = function* ({ root }, v) {
  const tree = v.tree('tree', root);
  const rechecks = v.tree(
    'times inspected as an ancestor',
    root.map((x) => (x === null ? null : 0)),
  );
  const queue = v.queue('BFS queue');
  const vars = v.vars();

  let frames = 0;
  const emit = function* (line: number, note: string): Generator<Frame, void, void> {
    if (frames < LIMIT) {
      frames++;
      yield v.frame(line, note);
    }
  };

  const parent = new Map<string, string>();
  const all: string[] = [];
  const ancCount = new Map<string, number>();

  vars.set('good', 0).set('ancestor checks', 0);

  const q: string[] = [tree.root!];
  queue.push(tree.value(tree.root!) as number);
  yield* emit(5, `Phase 1: BFS from root ${tree.value(tree.root!)} to record every node's parent pointer`);

  while (q.length > 0) {
    const id = q.shift()!;
    queue.shift();
    all.push(id);
    tree.pointer('bfs', id).mark(id, 'active');

    const leftId = tree.left(id);
    if (leftId !== null) {
      parent.set(leftId, id);
      q.push(leftId);
      queue.push(tree.value(leftId) as number);
    }
    const rightId = tree.right(id);
    if (rightId !== null) {
      parent.set(rightId, id);
      q.push(rightId);
      queue.push(tree.value(rightId) as number);
    }

    yield* emit(9, `Record ${tree.value(id)} and link its children in the parent map`);
  }

  tree.pointer('bfs', null);
  let good = 0;
  let checks = 0;

  for (const id of all) {
    const val = tree.value(id) as number;
    let ok = true;
    tree.pointer('node', id).mark(id, 'active');

    let anc = parent.get(id) ?? null;
    if (anc === null) {
      good++;
      vars.set('good', good).mark('good', 'found');
      tree.keep(id, 'found').mark(id, 'found');
      yield* emit(29, `Root ${val} has no ancestors: good = ${good}`);
      continue;
    }

    while (anc !== null) {
      const ancVal = tree.value(anc) as number;
      const times = (ancCount.get(anc) ?? 0) + 1;
      ancCount.set(anc, times);
      checks++;
      rechecks.setValue(anc, times).mark(anc, times > 1 ? 'bad' : 'compare');
      vars.set('ancestor checks', checks).mark('ancestor checks', times > 1 ? 'bad' : 'active');
      tree.pointer('anc', anc).mark(id, 'active').mark(anc, ancVal > val ? 'bad' : 'compare');

      if (ancVal > val) {
        ok = false;
        yield* emit(24, `Walk up from ${val}: ancestor ${ancVal} > ${val} → not good, stop climbing`);
        break;
      }

      yield* emit(
        23,
        `Walk up from ${val}: ancestor ${ancVal} ≤ ${val}${times > 1 ? ` (inspected ${times}× across descendants)` : ''}`,
      );
      anc = parent.get(anc) ?? null;
    }

    tree.pointer('anc', null);
    if (ok) {
      good++;
      vars.set('good', good).mark('good', 'found');
      tree.keep(id, 'found').mark(id, 'found');
      yield* emit(29, `No ancestor beat ${val} → good = ${good}`);
    } else {
      tree.keep(id, 'muted');
    }
  }

  tree.pointer('node', null).pointer('anc', null);
  if (checks > all.length) vars.mark('ancestor checks', 'bad');
  yield v.frame(
    32,
    `Return ${good} (${checks} upward ancestor checks across ${all.length} nodes; ~5·10⁹ on an increasing chain of 10⁵)`,
  );
  return good;
};

export default trace;
