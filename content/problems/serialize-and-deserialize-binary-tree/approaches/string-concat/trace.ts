import type { Frame, TraceFn, TreeHandle } from '@viz';

const LIMIT = 1500;

const trace: TraceFn<{ root: (number | null)[] }> = function* ({ root }, v) {
  const tree = v.tree('original tree', root);
  const data = v.array('tokens appended via +=', []);
  const rebuilt = v.tree('rebuilt tree');
  const vars = v.vars();

  let serialized = '';
  let charsCopied = 0;
  const tokens: string[] = [];
  let frames = 0;

  const emit = function* (line: number, note: string): Generator<Frame, void, void> {
    if (frames < LIMIT) {
      frames++;
      yield v.frame(line, note);
    }
  };

  vars.set('string len', 0).set('chars copied by +=', 0);
  yield* emit(5, 'Start with serialized = ""; each += allocates a brand-new String and copies everything written so far');

  function* write(id: string | null): Generator<Frame, void, void> {
    if (id === null) {
      const prevLen = serialized.length;
      const piece = '#,';
      serialized += piece;
      charsCopied += prevLen + piece.length;
      tokens.push('#');
      data.push('#').mark(data.length - 1, prevLen > 0 ? 'bad' : 'active');
      vars
        .set('string len', serialized.length)
        .set('chars copied by +=', charsCopied)
        .mark('chars copied by +=', prevLen > 0 ? 'bad' : 'active');
      yield* emit(
        12,
        prevLen > 0
          ? `serialized += "#,": re-copy ${prevLen} existing chars + 2 new chars (${charsCopied} total char copies)`
          : 'serialized += "#,": write null marker (2 chars)',
      );
      return;
    }

    const val = tree.value(id) as number;
    const prevLen = serialized.length;
    const piece = `${val},`;
    serialized += piece;
    charsCopied += prevLen + piece.length;
    tokens.push(String(val));
    data.push(String(val)).mark(data.length - 1, prevLen > 0 ? 'bad' : 'active');
    tree.pointer('node', id).keep(id, 'done').mark(id, 'active');
    vars
      .set('string len', serialized.length)
      .set('chars copied by +=', charsCopied)
      .mark('chars copied by +=', prevLen > 0 ? 'bad' : 'active');
    yield* emit(
      15,
      prevLen > 0
        ? `serialized += "${piece}": re-copy ${prevLen} existing chars + ${piece.length} new chars`
        : `serialized += "${piece}": write root token`,
    );

    yield* write(tree.left(id));
    yield* write(tree.right(id));
  }

  yield* write(tree.root);
  tree.pointer('node', null);
  yield* emit(
    7,
    `serialize finished "${serialized}" (len ${serialized.length}, but += copied ${charsCopied} chars total!)`,
  );

  let idx = 0;
  yield* emit(21, `deserialize splits "${serialized}" into ${tokens.length} token${tokens.length === 1 ? '' : 's'}`);

  function* read(parent: string | null, isLeft: boolean): Generator<Frame, string | null, void> {
    const at = idx++;
    const tok = tokens[at];
    data.pointer('poll', at).keep(at, 'done').mark(at, 'active');
    if (tok === '#') {
      yield* emit(28, `Token "${tok}" → null`);
      return null;
    }
    const val = Number(tok);
    const id = rebuilt.add(val);
    if (parent === null) rebuilt.setRoot(id);
    else if (isLeft) rebuilt.setLeft(parent, id);
    else rebuilt.setRight(parent, id);
    rebuilt.pointer('node', id).keep(id, 'done').mark(id, 'active');
    yield* emit(30, `Token "${tok}" → new TreeNode(${val})`);
    yield* read(id, true);
    yield* read(id, false);
    return id;
  }

  yield* read(null, true);
  data.pointer('poll', null);
  rebuilt.pointer('node', null).keep([...rebuilt.ids], 'found');
  if (charsCopied > serialized.length) vars.mark('chars copied by +=', 'bad');
  yield v.frame(
    22,
    `Rebuilt tree matches original, but string += copied ${charsCopied} chars for a ${serialized.length}-char output (~10¹¹ copies at n = 10⁵)`,
  );
  return levelOrder(rebuilt);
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
