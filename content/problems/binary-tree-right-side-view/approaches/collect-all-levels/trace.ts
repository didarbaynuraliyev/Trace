import type { Frame, TraceFn } from '@viz';

const LIMIT = 1500;

const trace: TraceFn<{ root: (number | null)[] }> = function* ({ root }, v) {
  const tree = v.tree('tree', root);
  const queue = v.queue('queue');
  const levels = v.map('levels  (depth → all values)');
  const view = v.array('view', []);
  const vars = v.vars();

  let frames = 0;
  const emit = function* (line: number, note: string): Generator<Frame, void, void> {
    if (frames < LIMIT) {
      frames++;
      yield v.frame(line, note);
    }
  };

  vars.set('stored in levels', 0).set('discarded later', 0);
  const allLevels: number[][] = [];
  let stored = 0;

  if (tree.root === null) {
    yield* emit(4, 'root is null, so skip the BFS loop: levels stays empty');
    yield v.frame(27, 'No levels were collected, so return an empty view []');
    return [];
  }

  const q: string[] = [tree.root];
  queue.push(tree.value(tree.root) as number);
  tree.mark(tree.root, 'active');
  yield* emit(6, `Start BFS with root ${tree.value(tree.root)} in the queue`);

  let depth = 0;
  while (q.length > 0) {
    const size = q.length;
    const levelVals: number[] = [];
    vars.set('depth', depth).set('size', size);
    yield* emit(8, `Depth ${depth}: poll all ${size} node${size === 1 ? '' : 's'} on this level into a fresh list`);

    for (let i = 0; i < size; i++) {
      const id = q.shift()!;
      queue.shift();
      const val = tree.value(id) as number;
      levelVals.push(val);
      stored++;
      vars.set('stored in levels', stored);
      levels.set(depth, [...levelVals]).mark(depth, 'active');
      tree.pointer('node', id).keep(id, i === size - 1 ? 'done' : 'bad').mark(id, 'active');

      const leftId = tree.left(id);
      if (leftId !== null) {
        q.push(leftId);
        queue.push(tree.value(leftId) as number);
      }
      const rightId = tree.right(id);
      if (rightId !== null) {
        q.push(rightId);
        queue.push(tree.value(rightId) as number);
      }

      yield* emit(
        12,
        i < size - 1
          ? `Store ${val} in levels[${depth}], even though nodes to its right on this level will hide it`
          : `Store ${val} as the last entry of levels[${depth}]`,
      );
    }

    allLevels.push(levelVals);
    levels.set(depth, [...levelVals]);
    depth++;
  }

  tree.pointer('node', null);
  const answer: number[] = [];
  let discarded = 0;

  for (let d = 0; d < allLevels.length; d++) {
    const lvl = allLevels[d];
    const last = lvl[lvl.length - 1];
    discarded += lvl.length - 1;
    answer.push(last);
    view.push(last).mark(view.length - 1, 'found');
    levels.mark(d, lvl.length > 1 ? 'bad' : 'found');
    vars.set('discarded later', discarded);
    if (lvl.length > 1) vars.mark('discarded later', 'bad');
    yield* emit(
      25,
      lvl.length > 1
        ? `Depth ${d}: take last value ${last} and ignore the ${lvl.length - 1} earlier stored value${lvl.length - 1 === 1 ? '' : 's'}`
        : `Depth ${d}: take the single value ${last}`,
    );
  }

  yield v.frame(
    27,
    `Return [${answer.join(', ')}] (stored ${stored} values across all level lists, ${discarded} of them unused)`,
  );
  return answer;
};

export default trace;
