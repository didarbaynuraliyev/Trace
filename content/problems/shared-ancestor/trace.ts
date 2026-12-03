import type { Frame, SeqHandle, TraceFn, TreeHandle, VarsHandle, Viz } from '@viz';

const DEPTH_LIMIT = 1000;

interface Walk {
  v: Viz;
  tree: TreeHandle;
  vars: VarsHandle;
  calls: SeqHandle;
  p: string;
  q: string;
  visited: number;
  labelled: boolean;
}

const trace: TraceFn<{ root: (number | null)[]; p: number; q: number }> = function* ({ root, p, q }, v) {
  const tree = v.tree('tree', root);
  const vars = v.vars();
  const calls = v.stack('call stack');
  const find = (value: number) => tree.ids.find((id) => tree.value(id) === value)!;
  const walk: Walk = { v, tree, vars, calls, p: find(p), q: find(q), visited: 0, labelled: false };
  tree.pointer('p', walk.p).pointer('q', walk.q).keep([walk.p, walk.q], 'compare');
  vars.set('p', p).set('q', q).set('nodes visited', 0);
  yield v.frame(
    3,
    'Values give no direction here, so search everywhere. Each call answers one question for its parent: what did I find below me?',
  );
  const answer = (yield* search(tree.root, walk))!;
  tree.pointer('node', null).keep(answer, 'found');
  const value = tree.value(answer) as number;
  vars.set('answer', value).mark('answer', 'found');
  yield v.frame(
    11,
    `The root's call returns ${value}: the node where the routes from ${p} and ${q} join, found in one walk over ${walk.visited} node${walk.visited === 1 ? '' : 's'}`,
  );
  return value;
};

const show = (tree: TreeHandle, id: string | null) => (id === null ? 'null' : String(tree.value(id)));

function* search(id: string | null, w: Walk): Generator<Frame, string | null, void> {
  if (id === null) return null;
  if (w.calls.length >= DEPTH_LIMIT) return searchQuietly(id, w);
  const { v, tree, vars, calls } = w;
  const value = tree.value(id) as number;
  w.visited++;
  vars.set('nodes visited', w.visited);
  calls.push(`nearestShared(${value})`);
  tree.pointer('node', id).mark(id, 'active');

  if (id === w.p || id === w.q) {
    tree.keep(id, 'found');
    yield v.frame(
      4,
      `${value} is one of the targets: return it without looking below. If the other target is down there, ${value} is the answer anyway`,
    );
    calls.pop();
    return id;
  }

  yield v.frame(6, `${value} is not a target. Ask its left subtree what it holds`);
  const fromLeft = yield* search(tree.left(id), w);
  tree.pointer('node', id).mark(id, 'active');
  vars.set('fromLeft', show(tree, fromLeft));
  yield v.frame(7, `Back at ${value}: the left side reported ${show(tree, fromLeft)}. Now ask the right subtree`);
  const fromRight = yield* search(tree.right(id), w);
  tree.pointer('node', id).mark(id, 'active');
  vars.set('fromLeft', show(tree, fromLeft)).set('fromRight', show(tree, fromRight));

  if (fromLeft !== null && fromRight !== null) {
    tree.keep(id, 'found').mark(id, 'found');
    yield v.frame(
      9,
      `${show(tree, fromLeft)} came up on the left and ${show(tree, fromRight)} on the right, so the targets split here: ${value} is the nearest shared ancestor`,
    );
    calls.pop();
    return id;
  }
  const passed = fromLeft ?? fromRight;
  tree.keep(id, 'done');
  const insight: boolean = !w.labelled && passed !== null;
  w.labelled ||= insight;
  yield v.frame(
    11,
    passed === null
      ? `Neither side found anything, so ${value} returns null`
      : `Only one side found something, so ${value} hands ${show(tree, passed)} up to its parent unchanged`,
    insight ? 'insight' : undefined,
  );
  calls.pop();
  return passed;
}

function searchQuietly(start: string, w: Walk): string | null {
  const { tree } = w;
  const found = new Map<string, string | null>();
  const report = (id: string | null) => (id === null ? null : found.get(id)!);
  const stack: [string, boolean][] = [[start, false]];
  while (stack.length) {
    const [id, expanded] = stack.pop()!;
    if (!expanded) {
      w.visited++;
      if (id === w.p || id === w.q) {
        found.set(id, id);
        continue;
      }
      stack.push([id, true]);
      const right = tree.right(id);
      const left = tree.left(id);
      if (right !== null) stack.push([right, false]);
      if (left !== null) stack.push([left, false]);
      continue;
    }
    const fromLeft = report(tree.left(id));
    const fromRight = report(tree.right(id));
    found.set(id, fromLeft !== null && fromRight !== null ? id : (fromLeft ?? fromRight));
  }
  w.vars.set('nodes visited', w.visited);
  return found.get(start)!;
}

export default trace;
