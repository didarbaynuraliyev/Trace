import type { Frame, TraceFn } from '@viz';

const LIMIT = 1500;

const trace: TraceFn<{ root: (number | null)[]; p: number; q: number }> = function* ({ root, p, q }, v) {
  const tree = v.tree('tree', root);
  const vars = v.vars();
  const stack = v.stack('call stack');
  const find = (val: number) => tree.ids.find((id) => tree.value(id) === val) ?? null;
  const targets = [find(p), find(q)].filter((id): id is string => id !== null);
  tree.keep(targets, 'compare');
  const show = (id: string | null) => (id === null ? 'null' : String(tree.value(id)));

  let visited = 0;
  let frames = 0;
  const emit = function* (line: number, note: string): Generator<Frame, void, void> {
    if (frames < LIMIT) {
      frames++;
      yield v.frame(line, note);
    }
  };

  vars.set('p', p).set('q', q).set('nodes visited', 0);
  yield* emit(2, 'Ignore BST ordering and search both subtrees like an unordered binary tree');

  function* lca(id: string | null): Generator<Frame, string | null, void> {
    if (id === null) return null;
    visited++;
    const val = tree.value(id) as number;
    stack.push(`lca(${val})`).mark(stack.length - 1, 'active');
    tree.pointer('root', id).mark(id, 'active');
    vars.set('nodes visited', visited).mark('nodes visited', 'bad');

    if (val === p || val === q) {
      tree.keep(id, 'found');
      yield* emit(4, `Hit target ${val}: return ${val} immediately`);
      stack.pop();
      return id;
    }

    yield* emit(6, `Visit ${val}: search BOTH left and right subtrees (${visited} nodes visited)`);
    const left = yield* lca(tree.left(id));
    const right = yield* lca(tree.right(id));
    tree.pointer('root', id);

    if (left !== null && right !== null) {
      tree.keep(id, 'found').mark(id, 'found');
      yield* emit(9, `At ${val}: left returned ${show(left)} and right returned ${show(right)} → ${val} is the LCA`);
      stack.pop();
      return id;
    }

    const res = left ?? right;
    if (res === null) tree.keep(id, 'bad');
    yield* emit(11, `At ${val}: bubble up ${show(res)}`);
    stack.pop();
    return res;
  }

  const ansId = yield* lca(tree.root);
  tree.pointer('root', null);
  const ansVal = ansId === null ? -1 : (tree.value(ansId) as number);
  vars.mark('nodes visited', 'bad');
  yield v.frame(
    11,
    `Return ${ansVal} after visiting ${visited} of ${tree.ids.length} nodes (BST walk only visits the path down to ${ansVal})`,
  );
  return ansVal;
};

export default trace;
