import type { Frame, TraceFn, TreeHandle } from '@viz';

function subtree(tree: TreeHandle, id: string | null): string[] {
  const out: string[] = [];
  const st = id === null ? [] : [id];
  while (st.length) {
    const cur = st.pop()!;
    out.push(cur);
    for (const ch of [tree.left(cur), tree.right(cur)]) if (ch !== null) st.push(ch);
  }
  return out;
}

const LIMIT = 1500;

const trace: TraceFn<{ root: (number | null)[]; p: number; q: number }> = function* ({ root, p, q }, v) {
  const tree = v.tree('tree', root);
  const vars = v.vars();
  const stack = v.stack('call stack');
  const find = (val: number) => tree.ids.find((id) => tree.value(id) === val) ?? null;
  const targets = [find(p), find(q)].filter((id): id is string => id !== null);
  tree.keep(targets, 'compare');

  let maxDepth = 0;
  let frames = 0;
  const emit = function* (line: number, note: string): Generator<Frame, void, void> {
    if (frames < LIMIT) {
      frames++;
      yield v.frame(line, note);
    }
  };

  vars.set('p', p).set('q', q).set('stack frames', 0);

  function* walk(id: string, depth: number): Generator<Frame, number, void> {
    if (depth > maxDepth) maxDepth = depth;
    const val = tree.value(id) as number;
    stack.push(`lca(${val}, ${p}, ${q})`).mark(stack.length - 1, 'active');
    tree.pointer('root', id).mark(id, 'active');
    vars.set('stack frames', maxDepth).mark('stack frames', 'bad');

    if (p < val && q < val) {
      tree.keep([id, ...subtree(tree, tree.right(id))], 'muted');
      yield* emit(4, `Both ${p} and ${q} < ${val}: recurse into left child (stack depth ${depth})`);
      const ans = yield* walk(tree.left(id)!, depth + 1);
      stack.pop();
      return ans;
    }

    if (p > val && q > val) {
      tree.keep([id, ...subtree(tree, tree.left(id))], 'muted');
      yield* emit(7, `Both ${p} and ${q} > ${val}: recurse into right child (stack depth ${depth})`);
      const ans = yield* walk(tree.right(id)!, depth + 1);
      stack.pop();
      return ans;
    }

    tree.keep(id, 'found').mark(id, 'found');
    yield* emit(9, `Split at ${val}: return ${val}`);
    stack.pop();
    return val;
  }

  const ans = yield* walk(tree.root!, 1);
  tree.pointer('root', null);
  vars.mark('stack frames', 'bad');
  yield v.frame(9, `Return ${ans} after pushing ${maxDepth} tail-recursive stack frame${maxDepth === 1 ? '' : 's'}`);
  return ans;
};

export default trace;
