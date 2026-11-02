import type { Frame, TraceFn } from '@viz';

const LIMIT = 1500;

const trace: TraceFn<{ root: (number | null)[] }> = function* ({ root }, v) {
  const tree = v.tree('tree', root);
  const visits = v.tree(
    'times scanned by maxVal / minVal',
    root.map((x) => (x === null ? null : 0)),
  );
  const calls = v.stack('call stack');
  const vars = v.vars();

  const scanCount = new Map<string, number>();
  let totalScans = 0;
  let frames = 0;

  const emit = function* (line: number, note: string): Generator<Frame, void, void> {
    if (frames < LIMIT) {
      frames++;
      yield v.frame(line, note);
    }
  };

  vars.set('subtree scans', 0);

  function* scanMax(id: string): Generator<Frame, number, void> {
    const val = tree.value(id) as number;
    const times = (scanCount.get(id) ?? 0) + 1;
    scanCount.set(id, times);
    totalScans++;
    visits.setValue(id, times).mark(id, times > 1 ? 'bad' : 'compare');
    vars.set('subtree scans', totalScans).mark('subtree scans', times > 1 ? 'bad' : 'active');
    tree.mark(id, times > 1 ? 'bad' : 'compare');

    let best = val;
    const l = tree.left(id);
    if (l !== null) best = Math.max(best, yield* scanMax(l));
    const r = tree.right(id);
    if (r !== null) best = Math.max(best, yield* scanMax(r));

    yield* emit(
      23,
      `maxVal(${val}) = ${best}${times > 1 ? ` (node ${val} scanned ${times}×!)` : ''}`,
    );
    return best;
  }

  function* scanMin(id: string): Generator<Frame, number, void> {
    const val = tree.value(id) as number;
    const times = (scanCount.get(id) ?? 0) + 1;
    scanCount.set(id, times);
    totalScans++;
    visits.setValue(id, times).mark(id, times > 1 ? 'bad' : 'compare');
    vars.set('subtree scans', totalScans).mark('subtree scans', times > 1 ? 'bad' : 'active');
    tree.mark(id, times > 1 ? 'bad' : 'compare');

    let best = val;
    const l = tree.left(id);
    if (l !== null) best = Math.min(best, yield* scanMin(l));
    const r = tree.right(id);
    if (r !== null) best = Math.min(best, yield* scanMin(r));

    yield* emit(
      34,
      `minVal(${val}) = ${best}${times > 1 ? ` (node ${val} scanned ${times}×!)` : ''}`,
    );
    return best;
  }

  function* check(id: string | null): Generator<Frame, boolean, void> {
    if (id === null) return true;

    const val = tree.value(id) as number;
    calls.push(`isValidBST(${val})`).mark(calls.length - 1, 'active');
    tree.pointer('root', id).mark(id, 'active');
    yield* emit(3, `Check root ${val}: scan its whole left subtree for max and whole right subtree for min`);

    const leftId = tree.left(id);
    if (leftId !== null) {
      const leftMax = yield* scanMax(leftId);
      tree.pointer('root', id).mark(id, 'active');
      if (leftMax >= val) {
        tree.keep(id, 'bad').mark(id, 'bad');
        yield* emit(7, `maxVal(left) = ${leftMax} ≥ ${val}: left subtree violates BST rule → return false`);
        calls.pop();
        return false;
      }
      yield* emit(6, `maxVal(left) = ${leftMax} < ${val}: left bound ok at ${val}`);
    }

    const rightId = tree.right(id);
    if (rightId !== null) {
      const rightMin = yield* scanMin(rightId);
      tree.pointer('root', id).mark(id, 'active');
      if (rightMin <= val) {
        tree.keep(id, 'bad').mark(id, 'bad');
        yield* emit(10, `minVal(right) = ${rightMin} ≤ ${val}: right subtree violates BST rule → return false`);
        calls.pop();
        return false;
      }
      yield* emit(9, `minVal(right) = ${rightMin} > ${val}: right bound ok at ${val}`);
    }

    const okLeft = yield* check(leftId);
    if (!okLeft) {
      calls.pop();
      return false;
    }
    const okRight = yield* check(rightId);
    if (okRight) tree.keep(id, 'done');
    calls.pop();
    return okRight;
  }

  const ans = yield* check(tree.root);
  tree.pointer('root', null);
  if (totalScans > tree.ids.length) vars.mark('subtree scans', 'bad');
  yield v.frame(
    12,
    `Return ${ans} (${totalScans} maxVal/minVal node visits across ${tree.ids.length} nodes; ~5·10⁹ on a chain of 10⁵)`,
  );
  return ans;
};

export default trace;
