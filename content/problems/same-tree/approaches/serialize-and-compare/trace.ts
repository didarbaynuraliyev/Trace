import type { Frame, TraceFn, TreeHandle } from '@viz';

const LIMIT = 1500;

const trace: TraceFn<{ p: (number | null)[]; q: (number | null)[] }> = function* ({ p, q }, v) {
  const tp = v.tree('p', p);
  const tq = v.tree('q', q);
  const spArr = v.array('sp  (preorder of p)', [] as string[]);
  const sqArr = v.array('sq  (preorder of q)', [] as string[]);
  const vars = v.vars();

  let frames = 0;
  const emit = function* (line: number, note: string): Generator<Frame, void, void> {
    if (frames < LIMIT) {
      frames++;
      yield v.frame(line, note);
    }
  };

  const sp: string[] = [];
  const sq: string[] = [];
  vars.set('tokens stored', 0);

  function* ser(
    tree: TreeHandle,
    id: string | null,
    out: string[],
    arr: ReturnType<typeof v.array>,
    name: string,
  ): Generator<Frame, void, void> {
    if (id === null) {
      out.push('#');
      arr.push('#').mark(out.length - 1, 'active');
      vars.set('tokens stored', sp.length + sq.length).mark('tokens stored', 'bad');
      yield* emit(12, `${name}: missing child → append "#,"`);
      return;
    }
    const val = String(tree.value(id));
    out.push(val);
    arr.push(val).mark(out.length - 1, 'active');
    tree.pointer('node', id).mark(id, 'active').keep(id, 'done');
    vars.set('tokens stored', sp.length + sq.length).mark('tokens stored', 'bad');
    yield* emit(15, `${name}: append "${val},"`);
    yield* ser(tree, tree.left(id), out, arr, name);
    yield* ser(tree, tree.right(id), out, arr, name);
  }

  yield* emit(5, 'Serialize all of p with null markers (even if p and q already differ at the root)');
  yield* ser(tp, tp.root, sp, spArr, 'p');
  tp.pointer('node', null);

  yield* emit(6, 'Now serialize all of q with null markers');
  yield* ser(tq, tq.root, sq, sqArr, 'q');
  tq.pointer('node', null);

  const strP = sp.map((t) => `${t},`).join('');
  const strQ = sq.map((t) => `${t},`).join('');
  const equal = strP === strQ;
  if (!equal) {
    const diffIdx = sp.findIndex((tok, idx) => tok !== sq[idx]);
    if (diffIdx >= 0 && diffIdx < sp.length) spArr.keep(diffIdx, 'bad');
    if (diffIdx >= 0 && diffIdx < sq.length) sqArr.keep(diffIdx, 'bad');
  } else {
    for (let i = 0; i < sp.length; i++) {
      spArr.keep(i, 'found');
      sqArr.keep(i, 'found');
    }
  }
  vars.mark('tokens stored', 'bad');
  yield v.frame(
    7,
    equal
      ? `Strings match ("${strP}"): return true after storing ${sp.length + sq.length} tokens`
      : `Strings differ at token #${sp.findIndex((tok, idx) => tok !== sq[idx])}: return false after serializing both whole trees`,
  );
  return equal;
};

export default trace;
