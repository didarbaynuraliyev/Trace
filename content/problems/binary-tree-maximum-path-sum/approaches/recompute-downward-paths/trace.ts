import type { Frame, TraceFn } from '@viz';

const LIMIT = 1500;
const INT_MIN = -2147483648;

const trace: TraceFn<{ root: (number | null)[] }> = function* ({ root }, v) {
  const tree = v.tree('tree', root);
  const visits = v.tree(
    'times visited by maxDown()',
    root.map((x) => (x === null ? null : 0)),
  );
  const calls = v.stack('call stack');
  const vars = v.vars();

  const count = new Map<string, number>();
  let downVisits = 0;
  let frames = 0;

  const emit = function* (line: number, note: string): Generator<Frame, void, void> {
    if (frames < LIMIT) {
      frames++;
      yield v.frame(line, note);
    }
  };

  vars.set('maxDown() visits', 0);

  function* maxDown(id: string | null): Generator<Frame, number, void> {
    if (id === null) return 0;

    const val = tree.value(id) as number;
    const times = (count.get(id) ?? 0) + 1;
    count.set(id, times);
    downVisits++;
    visits.setValue(id, times).mark(id, times > 1 ? 'bad' : 'compare');
    vars.set('maxDown() visits', downVisits).mark('maxDown() visits', times > 1 ? 'bad' : 'active');
    tree.mark(id, times > 1 ? 'bad' : 'compare');

    const dl = yield* maxDown(tree.left(id));
    const dr = yield* maxDown(tree.right(id));
    const child = Math.max(0, Math.max(dl, dr));
    const gain = val + child;

    yield* emit(
      18,
      `maxDown(${val}) = ${val} + ${child} = ${gain}${times > 1 ? ` (recomputed ${times}×!)` : ''}`,
    );
    return gain;
  }

  function* solve(id: string | null): Generator<Frame, number, void> {
    if (id === null) return INT_MIN;

    const val = tree.value(id) as number;
    calls.push(`maxPathSum(${val})`).mark(calls.length - 1, 'active');
    tree.pointer('peak', id).mark(id, 'active');
    yield* emit(6, `Score ${val} as peak: walk both subtrees from scratch with maxDown()`);

    const leftGain = Math.max(0, yield* maxDown(tree.left(id)));
    const rightGain = Math.max(0, yield* maxDown(tree.right(id)));
    const throughRoot = val + leftGain + rightGain;
    vars.set('throughRoot', throughRoot).mark('throughRoot', 'active');
    tree.pointer('peak', id).mark(id, 'active');
    yield* emit(
      8,
      `Peak at ${val}: ${val} + ${leftGain} + ${rightGain} = ${throughRoot}; now recurse into children to score lower peaks`,
    );

    const bestLeft = yield* solve(tree.left(id));
    const bestRight = yield* solve(tree.right(id));
    const bestChild = Math.max(bestLeft, bestRight);
    const ans = Math.max(throughRoot, bestChild);

    tree.pointer('peak', id).keep(id, 'done').mark(id, 'found');
    yield* emit(
      10,
      `maxPathSum(${val}) = max(through=${throughRoot}, children=${bestChild === INT_MIN ? '-∞' : bestChild}) = ${ans}`,
    );
    calls.pop();
    return ans;
  }

  const answer = yield* solve(tree.root);
  tree.pointer('peak', null);
  if (downVisits > tree.ids.length) vars.mark('maxDown() visits', 'bad');
  yield v.frame(
    10,
    `Return ${answer} (${downVisits} maxDown() visits across ${tree.ids.length} nodes; ~5·10⁹ on a chain of 10⁵)`,
  );
  return answer;
};

export default trace;
