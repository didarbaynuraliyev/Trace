import type { Frame, TraceFn, TreeHandle } from '@viz';

const LIMIT = 1500;

const trace: TraceFn<{ root: (number | null)[] }> = function* ({ root }, v) {
  const tree = v.tree('original tree', root);
  const qViz = v.queue('BFS queue');
  const data = v.array('level-order tokens', []);
  const rebuilt = v.tree('rebuilt tree');

  let frames = 0;
  const emit = function* (line: number, note: string): Generator<Frame, void, void> {
    if (frames < LIMIT) {
      frames++;
      yield v.frame(line, note);
    }
  };

  if (tree.root === null) {
    yield* emit(3, 'serialize: root is null');
    yield* emit(4, 'serialize returns "" for an empty tree');
    yield* emit(23, 'deserialize: data.isEmpty() is true');
    yield v.frame(24, 'deserialize returns null');
    return [];
  }

  const tokens: string[] = [];
  const q: (string | null)[] = [tree.root];
  qViz.push(tree.value(tree.root) as number);
  yield* emit(8, `serialize: enqueue root ${tree.value(tree.root)} (LinkedList queue allows null children)`);

  while (q.length > 0) {
    const id = q.shift()!;
    qViz.shift();
    if (id === null) {
      tokens.push('#');
      data.push('#').mark(data.length - 1, 'compare');
      yield* emit(12, 'Polled null placeholder → append "#,"');
    } else {
      const val = tree.value(id) as number;
      tokens.push(String(val));
      data.push(String(val)).mark(data.length - 1, 'active');
      tree.pointer('node', id).keep(id, 'done').mark(id, 'active');
      const l = tree.left(id);
      const r = tree.right(id);
      q.push(l, r);
      qViz.push(l === null ? '#' : (tree.value(l) as number));
      qViz.push(r === null ? '#' : (tree.value(r) as number));
      yield* emit(14, `Polled ${val} → append "${val}," and enqueue both child slots (even if null)`);
    }
  }

  tree.pointer('node', null);
  const serialized = tokens.map((t) => `${t},`).join('');
  yield* emit(19, `serialize returns "${serialized}"`);

  tree.keep([...tree.ids], 'muted');
  const rootVal = Number(tokens[0]);
  const rootId = rebuilt.add(rootVal);
  rebuilt.setRoot(rootId);
  const rq: string[] = [rootId];
  qViz.push(rootVal);
  data.pointer('i', 0).keep(0, 'done').mark(0, 'found');
  rebuilt.pointer('parent', rootId).keep(rootId, 'done').mark(rootId, 'active');
  yield* emit(27, `deserialize: tokens[0] = "${tokens[0]}" becomes root ${rootVal}; i starts at 1`);

  let i = 1;
  while (rq.length > 0 && i < tokens.length) {
    const parent = rq.shift()!;
    qViz.shift();
    const pVal = rebuilt.value(parent);
    rebuilt.pointer('parent', parent).mark(parent, 'active');

    data.pointer('i', i).keep(i, 'done').mark(i, 'active');
    if (tokens[i] !== '#') {
      const lVal = Number(tokens[i]);
      const lId = rebuilt.add(lVal);
      rebuilt.setLeft(parent, lId);
      rebuilt.keep(lId, 'done').mark(lId, 'found');
      rq.push(lId);
      qViz.push(lVal);
      yield* emit(34, `tokens[${i}] = "${tokens[i]}" → attach ${lVal} as left child of ${pVal}`);
    } else {
      yield* emit(33, `tokens[${i}] = "#" → ${pVal}.left stays null`);
    }
    i++;

    if (i < tokens.length) {
      data.pointer('i', i).keep(i, 'done').mark(i, 'active');
      if (tokens[i] !== '#') {
        const rVal = Number(tokens[i]);
        const rId = rebuilt.add(rVal);
        rebuilt.setRight(parent, rId);
        rebuilt.keep(rId, 'done').mark(rId, 'found');
        rq.push(rId);
        qViz.push(rVal);
        yield* emit(39, `tokens[${i}] = "${tokens[i]}" → attach ${rVal} as right child of ${pVal}`);
      } else {
        yield* emit(38, `tokens[${i}] = "#" → ${pVal}.right stays null`);
      }
      i++;
    }
  }

  data.pointer('i', null);
  rebuilt.pointer('parent', null).keep([...rebuilt.ids], 'found');
  tree.keep([...tree.ids], 'found');
  yield v.frame(44, 'Level-order BFS round trip complete with zero recursion');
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
