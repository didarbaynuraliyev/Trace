import type { Frame, SeqHandle, TraceFn, TreeHandle, VarsHandle, Viz } from '@viz';

interface Scene {
  v: Viz;
  tree: TreeHandle;
  heights: TreeHandle;
  calls: SeqHandle;
  vars: VarsHandle;
  shownBase: boolean;
  shownInsight: boolean;
}

const trace: TraceFn<{ root: (number | null)[] }> = function* ({ root }, v) {
  const tree = v.tree('tree', root);
  const heights = v.tree('height reported by each subtree', root.map((x) => (x === null ? null : '·')));
  const calls = v.stack('call stack');
  const vars = v.vars('current call');
  const scene: Scene = { v, tree, heights, calls, vars, shownBase: false, shownInsight: false };
  yield v.frame(
    3,
    tree.root === null
      ? 'The tree is empty'
      : 'Heights travel up from the leaves. A node that is out of balance reports -1 instead of a height',
  );
  const h = yield* height(tree.root, 'The tree', scene);
  const balanced = h !== -1;
  tree.pointer('node', null);
  if (balanced && tree.root !== null) tree.keep(tree.ids, 'found');
  yield v.frame(
    3,
    balanced
      ? `height(root) = ${h}, not -1: every node passed its check, so return true`
      : 'height(root) = -1: some node was out of balance, so return false',
  );
  return balanced;
};

function* height(id: string | null, where: string, s: Scene): Generator<Frame, number, void> {
  const { v, tree, calls, vars } = s;
  if (id === null) {
    if (!s.shownBase) {
      s.shownBase = true;
      calls.push('height(null) → 0');
      calls.mark(calls.length - 1, 'found');
      yield v.frame(8, `${where} is empty. An empty subtree has height 0 and is trivially balanced`);
      calls.pop();
    }
    return 0;
  }
  const value = tree.value(id);
  const leftId = tree.left(id);
  const rightId = tree.right(id);
  const leaf = leftId === null && rightId === null;
  calls.push(`height(${value})`);
  vars.set('left', '?').set('right', '?');
  focus(s, id);
  yield v.frame(
    10,
    leaf
      ? `height(${value}): a leaf, so both of its sides have height 0`
      : leftId === null
        ? `height(${value}): ${value} has no left child, so its left height is 0`
        : `height(${value}): first get the height of the left subtree under ${tree.value(leftId)}`,
  );
  const left = yield* height(leftId, `${value}'s left child`, s);
  vars.set('left', left);
  if (left === -1) return yield* fail(id, rightId, 12, `The left side of ${value} already failed, so ${value} reports -1 at once`, s);
  if (!leaf) {
    focus(s, id);
    vars.mark('left', 'found');
    yield v.frame(
      14,
      rightId === null
        ? `Left side of ${value} has height ${left}; ${value} has no right child, so its right height is 0`
        : `Left side of ${value} has height ${left}; now the right subtree under ${tree.value(rightId)}`,
    );
  }
  const right = yield* height(rightId, `${value}'s right child`, s);
  vars.set('left', left).set('right', right);
  if (right === -1) return yield* fail(id, null, 16, `The right side of ${value} failed, so ${value} reports -1 too`, s);
  if (Math.abs(left - right) > 1) return yield* imbalance(id, left, right, s);
  const result = 1 + Math.max(left, right);
  settle(id, result, s);
  tree.keep(id, 'done');
  yield v.frame(
    21,
    `|${left} − ${right}| = ${Math.abs(left - right)} ≤ 1, so ${value} is balanced. Its height is 1 + max(${left}, ${right}) = ${result}`,
  );
  calls.pop();
  return result;
}

function* fail(id: string, skipped: string | null, line: number, note: string, s: Scene): Generator<Frame, number, void> {
  const { v, tree, heights } = s;
  const muted = subtree(tree, skipped);
  tree.keep(muted, 'muted');
  heights.keep(muted, 'muted');
  settle(id, -1, s);
  tree.keep(id, 'done');
  heights.keep(id, 'bad');
  yield v.frame(line, muted.length ? `${note}; its right subtree is never visited` : note);
  s.calls.pop();
  return -1;
}

function* imbalance(id: string, left: number, right: number, s: Scene): Generator<Frame, number, void> {
  const { v, tree, heights } = s;
  const value = tree.value(id);
  settle(id, -1, s);
  tree.keep(id, 'bad');
  heights.keep(id, 'bad');
  const insight = !s.shownInsight;
  s.shownInsight = true;
  yield v.frame(
    19,
    `|${left} − ${right}| = ${Math.abs(left - right)} > 1: ${value} is out of balance, so it reports -1 instead of a height`,
    insight ? 'insight' : undefined,
  );
  s.calls.pop();
  return -1;
}

function settle(id: string, result: number, s: Scene) {
  const { tree, heights, calls } = s;
  focus(s, id);
  heights.setValue(id, result).keep(id, 'done').mark(id, result === -1 ? 'bad' : 'found');
  calls.pop();
  calls.push(`height(${tree.value(id)}) → ${result}`);
  calls.mark(calls.length - 1, result === -1 ? 'bad' : 'found');
}

function focus(s: Scene, id: string) {
  s.tree.pointer('node', id).mark(id, 'active');
  s.heights.mark(id, 'active');
}

function subtree(tree: TreeHandle, id: string | null): string[] {
  const out: string[] = [];
  const stack = id === null ? [] : [id];
  while (stack.length) {
    const current = stack.pop()!;
    out.push(current);
    for (const child of [tree.left(current), tree.right(current)]) if (child !== null) stack.push(child);
  }
  return out;
}

export default trace;
