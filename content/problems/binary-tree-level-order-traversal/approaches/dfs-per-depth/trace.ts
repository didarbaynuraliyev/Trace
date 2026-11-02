import type { Frame, TraceFn } from '@viz';

const LIMIT = 1500;

const trace: TraceFn<{ root: (number | null)[] }> = function* ({ root }, v) {
  const tree = v.tree('tree', root);
  const levels = v.map('levels');
  const vars = v.vars();

  let visits = 0;
  let frames = 0;
  const emit = function* (line: number, note: string): Generator<Frame, void, void> {
    if (frames < LIMIT) {
      frames++;
      yield v.frame(line, note);
    }
  };

  function measure(id: string | null): number {
    if (id === null) return 0;
    visits++;
    return 1 + Math.max(measure(tree.left(id)), measure(tree.right(id)));
  }

  const h = measure(tree.root);
  vars.set('height', h).set('node visits', visits);
  yield* emit(4, `Measure height = ${h} (${visits} node visits)`);

  const result: number[][] = [];
  for (let d = 0; d < h; d++) {
    const level: number[] = [];
    vars.set('target depth d', d);
    yield* emit(5, `Start a fresh DFS from root to collect only depth ${d}`);

    function* collect(id: string | null, rem: number): Generator<Frame, void, void> {
      if (id === null) return;
      visits++;
      vars.set('node visits', visits).mark('node visits', 'bad');
      const val = tree.value(id) as number;
      if (rem === 0) {
        level.push(val);
        tree.mark(id, 'found').keep(id, 'done');
        yield* emit(25, `Reached target depth ${d} at ${val}: append to level`);
        return;
      }
      tree.mark(id, 'bad');
      yield* emit(28, `Re-walk upper node ${val} (${rem} step${rem === 1 ? '' : 's'} left to depth ${d})`);
      yield* collect(tree.left(id), rem - 1);
      yield* collect(tree.right(id), rem - 1);
    }

    yield* collect(tree.root, d);
    result.push(level);
    levels.set(d, [...level]).mark(d, 'found');
    yield* emit(8, `Completed depth ${d}: [${level.join(', ')}]`);
  }

  if (visits > tree.ids.length) vars.mark('node visits', 'bad');
  yield v.frame(
    10,
    `Return ${result.length} level${result.length === 1 ? '' : 's'} (${visits} total node visits for ${tree.ids.length} nodes)`,
  );
  return result;
};

export default trace;
