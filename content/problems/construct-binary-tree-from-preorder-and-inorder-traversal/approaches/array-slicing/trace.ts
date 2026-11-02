import type { Frame, TraceFn, TreeHandle } from '@viz';

const LIMIT = 1500;

const trace: TraceFn<{ preorder: number[]; inorder: number[] }> = function* ({ preorder, inorder }, v) {
  const pre = v.array('current preorder slice', preorder);
  const ino = v.array('current inorder slice', inorder);
  const tree = v.tree('tree');
  const calls = v.stack('call stack  (each frame holds 2 array slices)');
  const vars = v.vars();

  let copiedInts = 0;
  let liveInts = preorder.length + inorder.length;
  let peakLiveInts = liveInts;
  let frames = 0;

  const emit = function* (line: number, note: string): Generator<Frame, void, void> {
    if (frames < LIMIT) {
      frames++;
      yield v.frame(line, note);
    }
  };

  vars.set('copied ints', 0).set('peak live slice ints', peakLiveInts);

  function* build(
    preSlice: number[],
    inSlice: number[],
    parent: string | null,
    isLeft: boolean,
  ): Generator<Frame, string | null, void> {
    pre.setAll(preSlice);
    ino.setAll(inSlice);

    if (preSlice.length === 0) {
      ino.pointer('mid', null);
      yield* emit(4, 'Empty slice (preorder.length == 0) → return null');
      return null;
    }

    const frameInts = preSlice.length + inSlice.length;
    calls.push(`buildTree(len=${preSlice.length}) [${frameInts} ints]`).mark(calls.length - 1, 'active');

    const rootVal = preSlice[0];
    pre.mark(0, 'active');
    let mid = 0;
    while (inSlice[mid] !== rootVal) {
      ino.pointer('mid', mid).mark(mid, 'bad');
      mid++;
    }
    ino.pointer('mid', mid).mark(mid, 'found');

    const id = tree.add(rootVal);
    if (parent === null) tree.setRoot(id);
    else if (isLeft) tree.setLeft(parent, id);
    else tree.setRight(parent, id);
    tree.pointer('root', id).mark(id, 'active');

    yield* emit(
      11,
      `rootVal = ${rootVal} found at slice mid = ${mid}: allocate 4 fresh sub-arrays via copyOfRange`,
    );

    const preLeft = preSlice.slice(1, 1 + mid);
    const inLeft = inSlice.slice(0, mid);
    const leftCopied = preLeft.length + inLeft.length;
    copiedInts += leftCopied;
    liveInts += leftCopied;
    if (liveInts > peakLiveInts) peakLiveInts = liveInts;
    vars
      .set('copied ints', copiedInts)
      .set('peak live slice ints', peakLiveInts);
    if (leftCopied > 0) {
      vars.mark('copied ints', 'bad').mark('peak live slice ints', 'bad');
      yield* emit(
        12,
        `Copy ${leftCopied} ints into left preorder/inorder slices (parent slices stay live on the call stack!)`,
      );
    }
    yield* build(preLeft, inLeft, id, true);
    liveInts -= leftCopied;

    const preRight = preSlice.slice(1 + mid);
    const inRight = inSlice.slice(mid + 1);
    const rightCopied = preRight.length + inRight.length;
    copiedInts += rightCopied;
    liveInts += rightCopied;
    if (liveInts > peakLiveInts) peakLiveInts = liveInts;
    pre.setAll(preSlice);
    ino.setAll(inSlice);
    vars
      .set('copied ints', copiedInts)
      .set('peak live slice ints', peakLiveInts);
    if (rightCopied > 0) {
      vars.mark('copied ints', 'bad').mark('peak live slice ints', 'bad');
      yield* emit(
        13,
        `Copy ${rightCopied} ints into right preorder/inorder slices`,
      );
    }
    yield* build(preRight, inRight, id, false);
    liveInts -= rightCopied;

    calls.pop();
    return id;
  }

  yield* build(preorder, inorder, null, true);

  pre.setAll(preorder);
  ino.setAll(inorder).pointer('mid', null);
  tree.pointer('root', null).keep([...tree.ids], 'found');
  if (copiedInts > 0) vars.mark('copied ints', 'bad').mark('peak live slice ints', 'bad');
  yield v.frame(
    14,
    `Tree rebuilt, but copyOfRange copied ${copiedInts} ints and held ${peakLiveInts} slice ints live at once (~40 GB on a chain of 10⁵ → OOM)`,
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
