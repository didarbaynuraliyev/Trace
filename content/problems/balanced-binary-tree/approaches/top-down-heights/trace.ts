import type { Frame, TraceFn } from '@viz';

const LIMIT = 1500;

const trace: TraceFn<{ root: (number | null)[] }> = function* ({ root }, v) {
  const tree = v.tree('tree', root);
  const visits = v.tree(
    'times height() visited each node',
    root.map((x) => (x === null ? null : 0)),
  );
  const vars = v.vars();
  const calls = v.stack('call stack');

  const count = new Map<string, number>();
  let totalHeightVisits = 0;
  let frames = 0;
  const emit = function* (line: number, note: string): Generator<Frame, void, void> {
    if (frames < LIMIT) {
      frames++;
      yield v.frame(line, note);
    }
  };

  vars.set('height() visits', 0);

  function* measure(id: string | null): Generator<Frame, number, void> {
    if (id === null) return 0;
    const times = (count.get(id) ?? 0) + 1;
    count.set(id, times);
    totalHeightVisits++;
    visits.setValue(id, times).mark(id, times > 1 ? 'bad' : 'active');
    tree.mark(id, times > 1 ? 'bad' : 'compare');
    vars.set('height() visits', totalHeightVisits).mark('height() visits', times > 1 ? 'bad' : 'active');
    const hl = yield* measure(tree.left(id));
    const hr = yield* measure(tree.right(id));
    const h = 1 + Math.max(hl, hr);
    yield* emit(
      17,
      `height(${tree.value(id)}) = ${h}${times > 1 ? ` (re-measured ${times}×!)` : ''}`,
    );
    return h;
  }

  function* check(id: string | null): Generator<Frame, boolean, void> {
    if (id === null) {
      yield* emit(4, 'Empty subtree is balanced');
      return true;
    }
    const val = tree.value(id);
    calls.push(`isBalanced(${val})`).mark(calls.length - 1, 'active');
    tree.pointer('root', id).mark(id, 'active');
    yield* emit(6, `At ${val}: compute left and right heights from scratch`);

    const left = yield* measure(tree.left(id));
    const right = yield* measure(tree.right(id));
    const diff = Math.abs(left - right);
    vars.set('left h', left).set('right h', right);

    if (diff > 1) {
      tree.keep(id, 'bad').mark(id, 'bad');
      yield* emit(8, `|${left} − ${right}| = ${diff} > 1 at ${val}: unbalanced → return false`);
      calls.pop();
      return false;
    }

    yield* emit(8, `|${left} − ${right}| = ${diff} ≤ 1 at ${val}; still must check both subtrees`);
    const okL = yield* check(tree.left(id));
    if (!okL) {
      calls.pop();
      return false;
    }
    const okR = yield* check(tree.right(id));
    if (okR) tree.keep(id, 'done');
    calls.pop();
    return okR;
  }

  const ans = yield* check(tree.root);
  tree.pointer('root', null);
  if (totalHeightVisits > tree.ids.length) vars.mark('height() visits', 'bad');
  yield v.frame(
    8,
    `Return ${ans} (${totalHeightVisits} height() visits across ${tree.ids.length} nodes)`,
  );
  return ans;
};

export default trace;
