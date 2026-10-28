import type { TraceFn, TreeHandle } from '@viz';

const trace: TraceFn<{ root: (number | null)[]; p: number; q: number }> = function* ({ root, p, q }, v) {
  const tree = v.tree('tree', root);
  const vars = v.vars();
  const find = (value: number) => tree.ids.find((id) => tree.value(id) === value) ?? null;
  const targets = [find(p), find(q)].filter((id): id is string => id !== null);
  tree.pointer('p', find(p)).pointer('q', find(q)).keep(targets, 'compare');
  const lo = Math.min(p, q);
  const hi = Math.max(p, q);
  let node = tree.root;
  const show = (id: string | null) => (id === null ? 'null' : tree.value(id));
  vars.set('p', p).set('q', q).set('node', show(node));
  tree.pointer('node', node);
  yield v.frame(
    3,
    'Start at the root. Smaller values live to the left and larger ones to the right, so one comparison tells where p and q are',
  );
  let moved = false;
  while (node !== null) {
    const value = tree.value(node) as number;
    tree.mark(node, 'active');
    vars.mark('node', 'active');
    if (p < value && q < value) {
      yield v.frame(5, `${p} and ${q} are both smaller than ${value}, so both must be in its left subtree`);
      tree.keep([node, ...subtree(tree, tree.right(node))], 'muted');
      node = tree.left(node);
      yield* step(node, 6, `Move left to ${show(node)}. ${value} and everything right of it can't hold both targets`);
    } else if (p > value && q > value) {
      yield v.frame(7, `${p} and ${q} are both larger than ${value}, so both must be in its right subtree`);
      tree.keep([node, ...subtree(tree, tree.left(node))], 'muted');
      node = tree.right(node);
      yield* step(node, 8, `Move right to ${show(node)}. ${value} and everything left of it can't hold both targets`);
    } else {
      tree.keep(node, 'found');
      vars.mark('node', 'found');
      const reason =
        value === p || value === q
          ? `${value} is one of the targets and the other lies below it, so ${value} is the lowest common ancestor`
          : `${lo} < ${value} < ${hi}: the targets split to different sides here, so no deeper node holds both. Return ${value}`;
      yield v.frame(10, reason);
      const toP = pathTo(tree, p);
      const toQ = pathTo(tree, q);
      tree.mark([...toP, ...toQ], 'found');
      const route = (path: string[]) => path.map((id) => tree.value(id)).join(' → ');
      const shared = toP.slice(0, toP.indexOf(node) + 1);
      const common = shared.length === 1 ? `only ${value}` : route(shared);
      yield v.frame(10, `The paths ${route(toP)} and ${route(toQ)} share ${common}, so ${value} is the deepest node on both`);
      return value;
    }
  }
  return null;

  function* step(next: string | null, line: number, note: string) {
    tree.pointer('node', next);
    vars.set('node', show(next)).mark('node', 'active');
    if (next !== null) tree.mark(next, 'active');
    yield v.frame(line, note, moved ? undefined : 'insight');
    moved = true;
  }
};

function pathTo(tree: TreeHandle, target: number): string[] {
  const out: string[] = [];
  let id = tree.root;
  while (id !== null) {
    out.push(id);
    const value = tree.value(id) as number;
    if (value === target) break;
    id = target < value ? tree.left(id) : tree.right(id);
  }
  return out;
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
