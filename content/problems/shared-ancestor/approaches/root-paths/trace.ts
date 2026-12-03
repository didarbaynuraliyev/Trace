import type { ArrayHandle, Frame, SeqHandle, TraceFn, TreeHandle, VarsHandle, Viz } from '@viz';

const DEPTH_LIMIT = 1000;

interface Search {
  v: Viz;
  tree: TreeHandle;
  vars: VarsHandle;
  calls: SeqHandle;
  view: ArrayHandle;
  path: string[];
  target: string;
  seen: Set<string>;
  visits: number;
  repeats: number;
}

const trace: TraceFn<{ root: (number | null)[]; p: number; q: number }> = function* ({ root, p, q }, v) {
  const tree = v.tree('tree', root);
  const toPView = v.array('toP  (root → p)', []);
  const toQView = v.array('toQ  (root → q)', []);
  const vars = v.vars();
  const calls = v.stack('call stack');
  const find = (value: number) => tree.ids.find((id) => tree.value(id) === value)!;
  const pId = find(p);
  const qId = find(q);
  tree.pointer('p', pId).pointer('q', qId).keep([pId, qId], 'compare');
  vars.set('p', p).set('q', q).set('nodes visited', 0).set('visited twice', 0);
  const seen = new Set<string>();
  const base = { v, tree, vars, calls, seen, visits: 0, repeats: 0 };
  yield v.frame(5, `Search for p = ${p}, keeping the path from the root to the current node`);

  const forP: Search = { ...base, view: toPView, path: [], target: pId };
  yield* findPath(tree.root, forP);
  const forQ: Search = { ...base, view: toQView, path: [], target: qId, visits: forP.visits, repeats: forP.repeats };
  tree.pointer('node', null);
  yield v.frame(6, `Found p. Now search again from the root for q = ${q}. Nodes already seen get visited a second time`);
  yield* findPath(tree.root, forQ);
  tree.pointer('node', null);

  const toP = forP.path;
  const toQ = forQ.path;
  let shared = 0;
  vars.set('shared', 0);
  yield v.frame(7, 'Both paths start at the root. Walk them side by side while they agree');
  while (shared < toP.length && shared < toQ.length && toP[shared] === toQ[shared]) {
    toPView.pointer('shared', shared).mark(shared, 'found');
    toQView.pointer('shared', shared).mark(shared, 'found');
    tree.mark(toP[shared], 'found');
    yield v.frame(8, `Both paths pass through ${tree.value(toP[shared])} at position ${shared}`);
    shared++;
    vars.set('shared', shared);
  }
  const answerId = toP[shared - 1];
  const answer = tree.value(answerId) as number;
  tree.keep(answerId, 'found').mark(answerId, 'found');
  toPView.pointer('shared', shared - 1).keep(shared - 1, 'found');
  toQView.pointer('shared', shared - 1).keep(shared - 1, 'found');
  vars.set('answer', answer).mark('answer', 'found').mark('visited twice', 'bad');
  const where = shared < toP.length && shared < toQ.length ? 'The paths split right after it' : 'One path ends there';
  yield v.frame(
    11,
    `${where}, so ${answer} is the last node they share. Two searches visited ${forQ.visits} nodes, ${forQ.repeats} of them twice`,
  );
  return answer;
};

function visit(id: string, s: Search) {
  s.visits++;
  if (s.seen.has(id)) s.repeats++;
  s.seen.add(id);
  s.vars.set('nodes visited', s.visits).set('visited twice', s.repeats);
}

function* findPath(id: string | null, s: Search): Generator<Frame, boolean, void> {
  if (id === null) return false;
  if (s.calls.length >= DEPTH_LIMIT) return findQuietly(id, s);
  const { v, tree, calls, view, path } = s;
  const value = tree.value(id) as number;
  const again = s.seen.has(id);
  visit(id, s);
  calls.push(`findPath(${value})`);
  path.push(id);
  view.push(value).mark(view.length - 1, 'active');
  tree.pointer('node', id).mark(id, again ? 'bad' : 'active');
  yield v.frame(18, `Add ${value} to the path${again ? ', a node the first search already visited' : ''}`);
  if (id === s.target) {
    view.keep(view.length - 1, 'found');
    yield v.frame(20, `${value} is the target: the path is complete`);
    calls.pop();
    return true;
  }
  if ((yield* findPath(tree.left(id), s)) || (yield* findPath(tree.right(id), s))) {
    calls.pop();
    return true;
  }
  path.pop();
  view.pop();
  tree.pointer('node', id).mark(id, 'muted');
  yield v.frame(22, `The target is not below ${value}: take it off the path`);
  calls.pop();
  return false;
}

function findQuietly(start: string, s: Search): boolean {
  const { tree, view, path } = s;
  const parent = new Map<string, string | null>([[start, null]]);
  const stack = [start];
  while (stack.length) {
    const id = stack.pop()!;
    visit(id, s);
    if (id === s.target) {
      const route: string[] = [];
      for (let at: string | null = id; at !== null; at = parent.get(at)!) route.push(at);
      for (const step of route.reverse()) {
        path.push(step);
        view.push(tree.value(step));
      }
      return true;
    }
    const right = tree.right(id);
    const left = tree.left(id);
    if (right !== null) {
      parent.set(right, id);
      stack.push(right);
    }
    if (left !== null) {
      parent.set(left, id);
      stack.push(left);
    }
  }
  return false;
}

export default trace;
