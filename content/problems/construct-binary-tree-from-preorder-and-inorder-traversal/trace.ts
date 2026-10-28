import type { ArrayHandle, Frame, MapHandle, SeqHandle, TraceFn, TreeHandle, Viz } from '@viz';

interface Build {
  v: Viz;
  preorder: number[];
  pre: ArrayHandle;
  ino: ArrayHandle;
  tree: TreeHandle;
  index: Map<number, number>;
  lookup: MapHandle;
  calls: SeqHandle;
  next: number;
  splits: number;
}

const span = (lo: number, hi: number) => Array.from({ length: Math.max(0, hi - lo + 1) }, (_, k) => lo + k);
const part = (lo: number, hi: number) => (lo > hi ? 'an empty range' : `inorder[${lo}..${hi}]`);
const side = (count: number, name: string) =>
  count === 0
    ? `nothing lies to its ${name}, so no ${name} subtree`
    : count === 1
      ? `the 1 value to its ${name} is its ${name} subtree`
      : `the ${count} values to its ${name} form its ${name} subtree`;

const trace: TraceFn<{ preorder: number[]; inorder: number[] }> = function* ({ preorder, inorder }, v) {
  const pre = v.array('preorder', preorder);
  const ino = v.array('inorder', inorder);
  const tree = v.tree('tree');
  const lookup = v.map('inorder index  (value → i)');
  const calls = v.stack('call stack');
  yield v.frame(7, 'preorder lists every root before its subtrees. inorder puts every root between its left subtree and its right subtree.');

  const index = new Map<number, number>();
  inorder.forEach((value, i) => {
    index.set(value, i);
    lookup.set(value, i);
  });
  yield v.frame(10, 'Record where each value sits in inorder, so finding a root later is one lookup instead of a scan');

  const n = inorder.length;
  pre.pointer('next', 0);
  ino.range(0, n - 1).pointer('lo', 0).pointer('hi', n - 1);
  yield v.frame(13, `next = 0. The whole tree fills inorder[0..${n - 1}].`);

  const b: Build = { v, preorder, pre, ino, tree, index, lookup, calls, next: 0, splits: 0 };
  yield* build(0, n - 1, null, true, b);

  pre.pointer('next', null);
  ino.range(null).pointer('lo', null).pointer('hi', null).pointer('mid', null);
  tree.pointer('root', null).keep([...tree.ids], 'found');
  yield v.frame(13, 'Every preorder value was used exactly once as a root, so the tree is complete');
  return levelOrder(tree);
};

function focus(b: Build, lo: number, hi: number, mid: number | null) {
  b.ino.range(lo, hi).pointer('lo', lo).pointer('hi', hi).pointer('mid', mid);
}

function* build(lo: number, hi: number, parent: string | null, leftSide: boolean, b: Build): Generator<Frame, string | null, void> {
  if (lo > hi) return null;
  const { v, pre, ino, tree, lookup, calls } = b;
  calls.push(`build(${lo}, ${hi})`);
  const at = b.next++;
  const value = b.preorder[at];
  const id = tree.add(value);
  if (parent === null) tree.setRoot(id);
  else if (leftSide) tree.setLeft(parent, id);
  else tree.setRight(parent, id);
  pre.keep(at, 'done').mark(at, 'active').pointer('next', at);
  focus(b, lo, hi, null);
  tree.pointer('root', id).mark(id, 'active');
  const where = parent === null ? 'the root of the whole tree' : `the ${leftSide ? 'left' : 'right'} child of ${tree.value(parent)}`;
  yield v.frame(21, `preorder[${at}] = ${value} is the first unused value, so it is the root of ${part(lo, hi)}: ${where}`);

  const mid = b.index.get(value)!;
  focus(b, lo, hi, mid);
  ino.keep(mid, 'done').mark(mid, 'found').mark(span(lo, mid - 1), 'compare');
  lookup.mark(value, 'active');
  tree.mark(id, 'active');
  pre.pointer('next', b.next < b.preorder.length ? b.next : null);
  b.splits++;
  const leftCount = mid - lo;
  const rightCount = hi - mid;
  yield v.frame(
    22,
    leftCount === 0 && rightCount === 0
      ? `${value} sits at inorder index ${mid}, alone in its range: no values on either side, so it will be a leaf`
      : `${value} sits at inorder index ${mid}: ${side(leftCount, 'left')}, and ${side(rightCount, 'right')}`,
    b.splits === 2 ? 'insight' : undefined,
  );

  yield* build(lo, mid - 1, id, true, b);

  if (mid + 1 <= hi) {
    focus(b, mid + 1, hi, mid);
    ino.mark(span(mid + 1, hi), 'compare');
    tree.pointer('root', id).mark(id, 'active');
    pre.pointer('next', b.next);
    yield v.frame(
      24,
      leftCount === 0
        ? `Nothing lies left of ${value} in its range, so it has no left child. Now build its right subtree from ${part(mid + 1, hi)}.`
        : `${value}'s left subtree is done and used up ${leftCount} preorder value${leftCount === 1 ? '' : 's'}. The next one roots its right subtree, ${part(mid + 1, hi)}.`,
    );
  }

  yield* build(mid + 1, hi, id, false, b);

  focus(b, lo, hi, mid);
  tree.pointer('root', id).mark(id, 'active');
  pre.pointer('next', b.next < b.preorder.length ? b.next : null);
  const missing = [leftCount === 0 ? 'left' : '', rightCount === 0 ? 'right' : ''].filter(Boolean);
  const detail = missing.length === 2 ? `${value} is a leaf: both sides of its range are empty` : missing.length === 1 ? `${value} has no ${missing[0]} child` : `Both subtrees of ${value} are built`;
  const target = parent === null ? 'this is the finished tree' : `return it to ${tree.value(parent)}`;
  yield v.frame(25, `${detail}; ${target}`);
  calls.pop();
  return id;
}

function levelOrder(tree: TreeHandle): (number | null)[] {
  const out: (number | null)[] = [];
  const queue: (string | null)[] = [tree.root];
  while (queue.length) {
    const id = queue.shift()!;
    out.push(id === null ? null : (tree.value(id) as number));
    if (id !== null) queue.push(tree.left(id), tree.right(id));
  }
  while (out.length && out[out.length - 1] === null) out.pop();
  return out;
}

export default trace;
