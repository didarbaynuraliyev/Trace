import type { Frame, SeqHandle, TraceFn, TreeHandle, VarsHandle, Viz } from '@viz';

interface Walk {
  v: Viz;
  tree: TreeHandle;
  vars: VarsHandle;
  calls: SeqHandle;
  visited: Set<string>;
  labelled: boolean;
}

interface Bound {
  value: number;
  from: string | null;
}

const show = (x: number) => (x === -Infinity ? '-∞' : x === Infinity ? '+∞' : String(x));
const range = (low: Bound, high: Bound) => `(${show(low.value)}, ${show(high.value)})`;

const trace: TraceFn<{ root: (number | null)[] }> = function* ({ root }, v) {
  const tree = v.tree('tree', root);
  const vars = v.vars('window');
  const calls = v.stack('call stack');
  const walk: Walk = { v, tree, vars, calls, visited: new Set(), labelled: false };
  vars.set('low', '-∞').set('node.val', '-').set('high', '+∞');
  yield v.frame(3, 'Every node must sit strictly inside a window (low, high) set by its ancestors. The root has no ancestors, so its window is (-∞, +∞).');

  const ok = yield* valid(tree.root, { value: -Infinity, from: null }, { value: Infinity, from: null }, null, walk);
  tree.pointer('node', null);
  if (ok) {
    tree.keep([...tree.ids], 'found');
    yield v.frame(3, 'Every node fit its window, so this is a valid BST');
  } else {
    const skipped = tree.ids.filter((id) => !walk.visited.has(id));
    tree.mark(skipped, 'muted');
    yield v.frame(
      3,
      skipped.length
        ? 'One node broke its window, so the answer is false. The greyed nodes were never checked: && stopped at the first failure.'
        : 'One node broke its window, so the answer is false',
    );
  }
  return ok;
};

function* valid(id: string | null, low: Bound, high: Bound, parent: string | null, w: Walk): Generator<Frame, boolean, void> {
  if (id === null) return true;
  const { v, tree, vars, calls } = w;
  const value = tree.value(id) as number;
  w.visited.add(id);
  calls.push(`valid(${value}, ${show(low.value)}, ${show(high.value)})`);
  vars.set('low', show(low.value)).set('node.val', value).set('high', show(high.value));
  tree.pointer('node', id).mark(id, 'active');
  if (low.from) tree.mark(low.from, 'compare');
  if (high.from) tree.mark(high.from, 'compare');

  const tooLow = value <= low.value;
  if (tooLow || value >= high.value) {
    const bound = tooLow ? low : high;
    const owner = tree.value(bound.from!) as number;
    const inherited = bound.from !== parent;
    const insight = inherited && !w.labelled;
    w.labelled ||= insight;
    tree.keep(id, 'bad').mark(id, 'bad');
    vars.mark(tooLow ? 'low' : 'high', 'bad');
    const side = tooLow ? 'right' : 'left';
    const need = tooLow ? 'greater than' : 'smaller than';
    const rule = value === bound.value
      ? `This ${value} is in the ${side} subtree of the ${owner} above it, where values must be strictly ${need} ${owner}. Equal is not enough.`
      : `${value} is in the ${side} subtree of ${owner}, so it must be strictly ${need} ${owner}.`;
    const parentNote = inherited ? ` Its parent ${tree.value(parent!)} is fine with it, but the bound comes from ${owner} higher up.` : '';
    yield v.frame(10, rule + parentNote, insight ? 'insight' : undefined);
    yield v.frame(11, `${value} is outside its window ${range(low, high)}: return false`);
    calls.pop();
    return false;
  }

  const left = tree.left(id);
  const right = tree.right(id);
  vars.mark('node.val', 'found');
  if (left === null && right === null) {
    tree.keep(id, 'found');
    yield v.frame(10, `${show(low.value)} < ${value} < ${show(high.value)}: ${value} fits its window, and as a leaf its subtree is valid`);
    calls.pop();
    return true;
  }
  tree.keep(id, 'done');
  yield v.frame(10, `${show(low.value)} < ${value} < ${show(high.value)}: ${value} fits the window its ancestors allow`);

  const self: Bound = { value, from: id };
  if (left !== null) {
    tree.mark(left, 'active');
    yield v.frame(13, `Go left: values there must stay below ${value} and above ${show(low.value)}, so the window becomes ${range(low, self)}`);
  }
  const leftOk = yield* valid(left, low, self, id, w);
  tree.pointer('node', id).mark(id, 'active');
  vars.set('low', show(low.value)).set('node.val', value).set('high', show(high.value));
  if (!leftOk) {
    yield v.frame(13, `The left subtree of ${value} failed, so && never looks at the right side: return false`);
    calls.pop();
    return false;
  }
  if (right !== null) {
    tree.mark(right, 'active');
    yield v.frame(14, `Go right: values there must exceed ${value} and stay below ${show(high.value)}, so the window becomes ${range(self, high)}`);
  }
  const rightOk = yield* valid(right, self, high, id, w);
  tree.pointer('node', id).mark(id, 'active');
  vars.set('low', show(low.value)).set('node.val', value).set('high', show(high.value));
  if (!rightOk) {
    yield v.frame(14, `The right subtree of ${value} failed: return false`);
    calls.pop();
    return false;
  }
  tree.keep(id, 'found');
  yield v.frame(14, `Both sides of ${value} hold: its whole subtree is a valid BST`);
  calls.pop();
  return true;
}

export default trace;
