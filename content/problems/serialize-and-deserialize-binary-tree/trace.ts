import type { ArrayHandle, Frame, SeqHandle, TraceFn, TreeHandle, Viz } from '@viz';

interface Codec {
  v: Viz;
  tree: TreeHandle;
  data: ArrayHandle;
  rebuilt: TreeHandle;
  calls: SeqHandle;
  tokens: string[];
  order: string[];
  next: number;
  built: number;
  labelled: boolean;
}

interface Slot {
  parent: string | null;
  left: boolean;
}

const where = (t: TreeHandle, slot: Slot) =>
  slot.parent === null ? 'the root' : `the ${slot.left ? 'left' : 'right'} child of ${t.value(slot.parent)}`;

const trace: TraceFn<{ root: (number | null)[] }> = function* ({ root }, v) {
  const tree = v.tree('original tree', root);
  const data = v.array('data  (tokens between commas)', []);
  const rebuilt = v.tree('rebuilt tree');
  const calls = v.stack('call stack');
  const c: Codec = { v, tree, data, rebuilt, calls, tokens: [], order: [], next: 0, built: 0, labelled: false };
  yield v.frame(3, 'serialize writes the tree in preorder: a node, then its left subtree, then its right subtree. A missing child is written as #.');

  yield* write(tree.root, { parent: null, left: true }, c);
  tree.pointer('node', null);
  const text = c.tokens.map((t) => `${t},`).join('');
  yield v.frame(5, `serialize returns "${text}". This string is all that deserialize receives.`);

  tree.keep([...tree.ids], 'muted');
  data.pointer('next', 0);
  yield v.frame(19, `deserialize splits the string on commas into ${c.tokens.length} token${c.tokens.length === 1 ? '' : 's'} and reads them front to back with the same preorder recursion`);

  yield* read({ parent: null, left: true }, c);
  data.pointer('next', null);
  tree.keep([...tree.ids], 'found');
  rebuilt.pointer('node', null).keep([...rebuilt.ids], 'found');
  yield v.frame(
    20,
    c.order.length
      ? 'Every token was used exactly once, and the rebuilt tree has the same shape and values as the original'
      : 'The single # means the tree is empty, so deserialize returns null',
  );
  return levelOrder(rebuilt);
};

function* write(id: string | null, slot: Slot, c: Codec): Generator<Frame, void, void> {
  const { v, tree, data, calls } = c;
  if (id === null) {
    c.tokens.push('#');
    data.push('#').mark(data.length - 1, 'active');
    if (slot.parent !== null) tree.pointer('node', slot.parent).mark(slot.parent, 'compare');
    yield v.frame(
      10,
      slot.parent === null
        ? 'The tree is empty: write a single # so the reader knows there is nothing here'
        : `${where(tree, slot)[0].toUpperCase()}${where(tree, slot).slice(1)} is missing: write # so the reader knows this branch ends here`,
    );
    return;
  }
  const value = tree.value(id) as number;
  calls.push(`write(${value})`);
  c.tokens.push(String(value));
  c.order.push(id);
  data.push(String(value)).mark(data.length - 1, 'active');
  tree.pointer('node', id).keep(id, 'done').mark(id, 'active');
  yield v.frame(
    13,
    slot.parent === null
      ? `Write the root ${value} first, then everything in its left subtree, then everything in its right subtree`
      : `Write ${value}, ${where(tree, slot)}. Its left subtree is written next, then its right subtree.`,
  );
  yield* write(tree.left(id), { parent: id, left: true }, c);
  yield* write(tree.right(id), { parent: id, left: false }, c);
  calls.pop();
}

function* read(slot: Slot, c: Codec): Generator<Frame, string | null, void> {
  const { v, tree, data, rebuilt } = c;
  const at = c.next++;
  const token = c.tokens[at];
  data.pointer('next', at).keep(at, 'done').mark(at, 'active');
  if (token === '#') {
    const upcoming = c.tokens[at + 1];
    const insight = slot.parent !== null && slot.left && upcoming !== undefined && upcoming !== '#' && !c.labelled;
    c.labelled ||= insight;
    if (slot.parent !== null) rebuilt.pointer('node', slot.parent).mark(slot.parent, 'compare');
    let note: string;
    if (slot.parent === null) note = '"#" right away: the tree is empty';
    else if (insight) {
      const owner = rebuilt.value(slot.parent!);
      note = `"#": ${owner} has no left child. This marker tells the reader the left branch is over, so the next token, ${upcoming}, must be ${owner}'s right child.`;
    } else note = `"#": ${where(rebuilt, slot)} is null`;
    yield v.frame(26, note, insight ? 'insight' : undefined);
    return null;
  }
  const value = Number(token);
  c.calls.push(`read() → ${value}`);
  const node = rebuilt.add(value);
  if (slot.parent === null) rebuilt.setRoot(node);
  else if (slot.left) rebuilt.setLeft(slot.parent, node);
  else rebuilt.setRight(slot.parent, node);
  const original = c.order[c.built++];
  tree.mark(original, 'compare');
  rebuilt.pointer('node', node).keep(node, 'done').mark(node, 'active');
  yield v.frame(28, `"${token}" becomes a new node, ${where(rebuilt, slot)}. The tokens right after it describe its left subtree.`);
  yield* read({ parent: node, left: true }, c);
  yield* read({ parent: node, left: false }, c);
  c.calls.pop();
  return node;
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
