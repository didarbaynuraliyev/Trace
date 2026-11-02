import type { Frame, TraceFn, TreeHandle } from '@viz';

const LIMIT = 1500;

const trace: TraceFn<{ preorder: number[]; inorder: number[] }> = function* ({ preorder, inorder }, v) {
  const pre = v.array('preorder', preorder);
  const ino = v.array('inorder', inorder);
  const tree = v.tree('tree');
  const calls = v.stack('call stack');
  const vars = v.vars();

  let next = 0;
  let scans = 0;
  let frames = 0;

  const emit = function* (line: number, note: string): Generator<Frame, void, void> {
    if (frames < LIMIT) {
      frames++;
      yield v.frame(line, note);
    }
  };

  vars.set('next', 0).set('inorder scans', 0);
  yield* emit(10, `Pass index bounds (0, ${inorder.length - 1}) instead of copying slices, but still scan inorder for each root`);

  function* build(
    lo: number,
    hi: number,
    parent: string | null,
    isLeft: boolean,
  ): Generator<Frame, string | null, void> {
    if (lo > hi) return null;

    calls.push(`build(${lo}, ${hi})`).mark(calls.length - 1, 'active');
    const at = next++;
    const rootVal = preorder[at];
    vars.set('next', next);
    pre.pointer('next', at).keep(at, 'done').mark(at, 'active');
    ino.range(lo, hi).pointer('lo', lo).pointer('hi', hi).pointer('mid', lo);

    let mid = lo;
    let stepsHere = 0;
    while (inorder[mid] !== rootVal) {
      scans++;
      stepsHere++;
      vars.set('inorder scans', scans).mark('inorder scans', 'bad');
      ino.pointer('mid', mid).mark(mid, 'bad');
      yield* emit(
        19,
        `Scan inorder[${mid}] = ${inorder[mid]} ≠ ${rootVal} (linear search across [${lo}..${hi}])`,
      );
      mid++;
    }
    scans++;
    stepsHere++;
    vars.set('inorder scans', scans).mark('inorder scans', stepsHere > 1 ? 'bad' : 'active');

    const id = tree.add(rootVal);
    if (parent === null) tree.setRoot(id);
    else if (isLeft) tree.setLeft(parent, id);
    else tree.setRight(parent, id);

    ino.pointer('mid', mid).keep(mid, 'done').mark(mid, 'found');
    tree.pointer('root', id).mark(id, 'active');
    yield* emit(
      22,
      `Found root ${rootVal} at inorder[${mid}] after ${stepsHere} comparison${stepsHere === 1 ? '' : 's'}`,
    );

    yield* build(lo, mid - 1, id, true);
    yield* build(mid + 1, hi, id, false);

    calls.pop();
    return id;
  }

  yield* build(0, inorder.length - 1, null, true);

  pre.pointer('next', null);
  ino.range(null).pointer('lo', null).pointer('hi', null).pointer('mid', null);
  tree.pointer('root', null).keep([...tree.ids], 'found');
  if (scans > inorder.length) vars.mark('inorder scans', 'bad');
  yield v.frame(
    25,
    `Tree rebuilt with ${scans} inorder comparisons for ${inorder.length} nodes (~5·10⁹ on a left-skewed chain of 10⁵)`,
  );
  return levelOrder(tree);
};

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
