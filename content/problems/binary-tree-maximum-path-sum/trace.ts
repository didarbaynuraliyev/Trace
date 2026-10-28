import type { Frame, MapHandle, Scalar, SeqHandle, TraceFn, TreeHandle, VarsHandle, Viz } from '@viz';

interface Walk {
  v: Viz;
  tree: TreeHandle;
  vars: VarsHandle;
  gains: MapHandle;
  calls: SeqHandle;
  best: number;
  bestPath: string[];
  labelled: boolean;
}

interface Gain {
  value: number;
  chain: string[];
}

const none: Gain = { value: 0, chain: [] };
const fmt = (x: number) => (x === -Infinity ? '-∞' : String(x));

const trace: TraceFn<{ root: (number | null)[] }> = function* ({ root }, v) {
  const tree = v.tree('tree', root);
  const vars = v.vars();
  const gains = v.map('gain(node) returned');
  const calls = v.stack('call stack');
  const walk: Walk = { v, tree, vars, gains, calls, best: -Infinity, bestPath: [], labelled: false };
  show(walk, '-', '-', '-', '-');
  yield v.frame(5, 'best starts below any real sum. Each gain(node) call reports the best path that starts at node and only goes down.');
  yield* gain(tree.root, walk);
  tree.pointer('node', null);
  vars.mark('best', 'found');
  yield v.frame(7, `Every node was scored as a peak. The best path, highlighted, sums to ${walk.best}.`);
  return walk.best;
};

function show(w: Walk, node: Scalar, left: Scalar, right: Scalar, through: Scalar) {
  w.vars.set('node', node).set('left', left).set('right', right).set('through', through).set('best', fmt(w.best));
}

function offer(name: string, raw: number, kept: number): string {
  if (raw < 0) return `The ${name} child offers ${raw}. A negative branch only lowers a sum, so cut it off: ${name} = 0.`;
  return `The ${name} child offers ${raw}, so ${name} = ${kept}`;
}

function* gain(id: string | null, w: Walk): Generator<Frame, Gain, void> {
  if (id === null) return none;
  const { v, tree, gains, calls } = w;
  const value = tree.value(id) as number;
  const leftId = tree.left(id);
  const rightId = tree.right(id);
  calls.push(`gain(${value})`);
  if (leftId !== null || rightId !== null) {
    tree.pointer('node', id).mark(id, 'active');
    show(w, value, '-', '-', '-');
    yield v.frame(14, `Visit ${value}. Before scoring it, find out how much each child can add going down.`);
  }

  let left = none;
  if (leftId !== null) {
    const raw = yield* gain(leftId, w);
    left = raw.value > 0 ? raw : none;
    tree.pointer('node', id).mark(id, 'active').mark(leftId, raw.value > 0 ? 'compare' : 'bad');
    show(w, value, left.value, '-', '-');
    yield v.frame(14, offer('left', raw.value, left.value));
  }

  let right = none;
  if (rightId !== null) {
    const raw = yield* gain(rightId, w);
    right = raw.value > 0 ? raw : none;
    tree.pointer('node', id).mark(id, 'active').mark(rightId, raw.value > 0 ? 'compare' : 'bad');
    show(w, value, left.value, right.value, '-');
    yield v.frame(15, offer('right', raw.value, right.value));
  }

  const through = value + left.value + right.value;
  const path = [...left.chain, id, ...right.chain];
  const leaf = leftId === null && rightId === null;
  const sum = leaf
    ? `${value} is a leaf, so the only path peaking there is ${value} itself`
    : `The best path that peaks at ${value} sums to ${left.value} + ${value < 0 ? `(${value})` : value} + ${right.value} = ${through}`;
  tree.pointer('node', id);
  if (through > w.best) {
    const previous = w.best;
    tree.keep(w.bestPath, 'done');
    w.best = through;
    w.bestPath = path;
    tree.keep(path, 'found').mark(id, 'active');
    show(w, value, left.value, right.value, through);
    w.vars.mark('best', 'found');
    yield v.frame(16, `${sum}. It beats best = ${fmt(previous)}, so it becomes the new best.`);
  } else {
    tree.mark(path, 'compare').mark(id, 'active');
    show(w, value, left.value, right.value, through);
    yield v.frame(16, `${sum}. It does not beat best = ${w.best}.`);
  }

  const up = value + Math.max(left.value, right.value);
  const chain = [id, ...(left.value >= right.value ? left.chain : right.chain)];
  if (!w.bestPath.includes(id)) tree.keep(id, 'done');
  gains.set(String(value), up).mark(String(value), 'active');
  const forked = left.value > 0 && right.value > 0;
  const insight = forked && !w.labelled;
  w.labelled ||= insight;
  tree.mark(chain, 'compare').mark(id, 'active');
  show(w, value, left.value, right.value, through);
  yield v.frame(
    17,
    forked
      ? `Return ${value} + max(${left.value}, ${right.value}) = ${up}, not ${through}: the parent can extend only one side, because a path cannot fork.`
      : `Return ${value} + max(${left.value}, ${right.value}) = ${up}: the best downward path starting at ${value}`,
    insight ? 'insight' : undefined,
  );
  calls.pop();
  return { value: up, chain };
}

export default trace;
