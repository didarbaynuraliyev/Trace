import type { ArrayHandle, Frame, SeqHandle, TraceFn, TreeHandle, VarsHandle, Viz } from '@viz';

interface Walk {
  v: Viz;
  tree: TreeHandle;
  path: ArrayHandle;
  vars: VarsHandle;
  calls: SeqHandle;
  ids: string[];
  labelled: boolean;
}

const trace: TraceFn<{ root: (number | null)[] }> = function* ({ root }, v) {
  const tree = v.tree('tree', root);
  const path = v.array('path from the root', []);
  const vars = v.vars();
  const calls = v.stack('call stack');
  const walk: Walk = { v, tree, path, vars, calls, ids: [], labelled: false };
  const start = tree.root!;
  const first = tree.value(start) as number;
  tree.mark(start, 'active');
  yield v.frame(3, `Walk down from the root carrying one number: the largest value on the path so far. It starts as the root's own value, ${first}.`);
  const total = yield* count(start, first, walk);
  tree.pointer('node', null);
  vars.set('answer', total).mark('answer', 'found');
  yield v.frame(3, `Every node was compared with the maximum above it once: ${total} good node${total === 1 ? '' : 's'}`);
  return total;
};

function verdict(value: number, maxOnPath: number, parent: number | null): string {
  if (parent === null) return `${value} is the root: nothing lies above it, so it is good`;
  if (value > maxOnPath) return `${value} > ${maxOnPath}, the largest value above it, so it is good`;
  if (value === maxOnPath) return `${value} ties the path maximum ${maxOnPath}. Ties count, so it is good`;
  if (value > parent) {
    return `${value} beats its parent ${parent}, but ${maxOnPath} higher up is larger, so it is not good. Only the path maximum matters.`;
  }
  return `${maxOnPath} above it is larger than ${value}, so it is not good`;
}

function* count(id: string | null, maxOnPath: number, w: Walk): Generator<Frame, number, void> {
  if (id === null) return 0;
  const { v, tree, path, vars, calls } = w;
  const value = tree.value(id) as number;
  const parentId = w.ids.length ? w.ids[w.ids.length - 1] : null;
  const holder = w.ids.findIndex((k) => tree.value(k) === maxOnPath);
  w.ids.push(id);
  path.push(value);
  calls.push(`count(${value}, max ${maxOnPath})`);
  vars.set('node', value).set('maxOnPath', maxOnPath);

  const good = value >= maxOnPath ? 1 : 0;
  const parent = parentId === null ? null : (tree.value(parentId) as number);
  const insight = !good && parent !== null && value > parent && !w.labelled;
  w.labelled ||= insight;
  tree.pointer('node', id).keep(id, good ? 'found' : 'done').mark(id, good ? 'active' : 'bad');
  path.mark(path.length - 1, good ? 'found' : 'bad');
  if (holder >= 0) {
    tree.mark(w.ids[holder], 'compare');
    path.mark(holder, 'compare');
  }
  vars.set('good', good);
  yield v.frame(10, verdict(value, maxOnPath, parent), insight ? 'insight' : undefined);

  const nextMax = Math.max(maxOnPath, value);
  if (tree.left(id) !== null || tree.right(id) !== null) {
    vars.set('nextMax', nextMax);
    tree.mark(id, 'active');
    yield v.frame(
      11,
      nextMax > maxOnPath
        ? `${value} raises the path maximum to ${nextMax}: every node below it has to reach ${nextMax}`
        : `The path maximum stays ${nextMax}; hand it to the children unchanged`,
    );
  }

  const left = yield* count(tree.left(id), nextMax, w);
  const right = yield* count(tree.right(id), nextMax, w);
  const total = good + left + right;
  tree.pointer('node', id).mark(id, 'active');
  vars.set('node', value).set('maxOnPath', maxOnPath).set('good', good);
  yield v.frame(
    14,
    tree.left(id) === null && tree.right(id) === null
      ? `${value} is a leaf: its subtree has ${total} good node${total === 1 ? '' : 's'}`
      : `Subtree of ${value}: ${good} (itself) + ${left} (left) + ${right} (right) = ${total} good`,
  );
  calls.pop();
  path.pop();
  w.ids.pop();
  return total;
}

export default trace;
