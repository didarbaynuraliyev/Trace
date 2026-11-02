import type { Frame, SeqHandle, TraceFn, TreeHandle, VarsHandle, Viz } from '@viz';

const LIMIT = 1500;

interface Scene {
  v: Viz;
  tree: TreeHandle;
  visits: TreeHandle;
  calls: SeqHandle;
  vars: VarsHandle;
  count: Map<string, number>;
  total: number;
  frames: number;
  shownBase: boolean;
  shownRepeat: boolean;
}

const trace: TraceFn<{ root: (number | null)[] }> = function* ({ root }, v) {
  const tree = v.tree('tree', root);
  const visits = v.tree('times height() has visited each node', root.map((x) => (x === null ? null : 0)));
  const calls = v.stack('call stack');
  const vars = v.vars();
  const s: Scene = {
    v, tree, visits, calls, vars, count: new Map(), total: 0, frames: 0, shownBase: false, shownRepeat: false,
  };
  vars.set('height visits', 0);
  const answer = yield* diameter(tree.root, 'The tree', s);
  const n = tree.ids.length;
  vars.mark('height visits', 'active');
  tree.pointer('node', null).pointer('h', null);
  const skipped = s.frames >= LIMIT ? 'The animation skipped the later steps, which repeat the same pattern. ' : '';
  const repeats = s.total - s.count.size;
  yield v.frame(
    9,
    repeats > 0
      ? `${skipped}The answer is ${answer}, but height() made ${s.total} visits for ${n} nodes, ${repeats} of them repeats: every node is measured again by each of its ancestors. On a chain of 10⁵ nodes that is about 5·10⁹ visits.`
      : `${skipped}The answer is ${answer}. This tree is too shallow for repeated visits, but in general every node is measured once per ancestor: on a chain of 10⁵ nodes that is about 5·10⁹ visits.`,
  );
  return answer;
};

function* show(s: Scene, line: number, note: string): Generator<Frame, void, void> {
  if (s.frames >= LIMIT) return;
  s.frames++;
  yield s.v.frame(line, note);
}

function* diameter(id: string | null, where: string, s: Scene): Generator<Frame, number, void> {
  const { tree, calls, vars } = s;
  if (id === null) {
    if (!s.shownBase) {
      s.shownBase = true;
      calls.push('diameter(null) → 0');
      calls.mark(calls.length - 1, 'found');
      yield* show(s, 4, `${where} is empty: there is no path inside it, so return 0`);
      calls.pop();
    }
    return 0;
  }
  const value = tree.value(id);
  const leftId = tree.left(id);
  const rightId = tree.right(id);
  const leaf = leftId === null && rightId === null;
  calls.push(`diameter(${value})`);
  vars.set('through', '?').set('inLeft', '?').set('inRight', '?');
  focus(s, id);

  if (!leaf) {
    yield* show(
      s,
      6,
      `diameter(${value}): the path that bends at ${value} needs the heights of both children, so height() walks both subtrees from scratch`,
    );
  }
  const left = yield* height(leftId, s);
  const right = yield* height(rightId, s);
  const through = left + right;
  vars.set('through', through).mark('through', 'active');
  focus(s, id);
  tree.pointer('h', null);
  yield* show(
    s,
    6,
    leaf
      ? `diameter(${value}): ${value} is a leaf, so both heights are 0 and through = 0`
      : `through = ${left} + ${right} = ${through}: the longest path that bends at ${value}`,
  );

  const inLeft = yield* diameter(leftId, `${value}'s left child`, s);
  vars.set('through', through).set('inLeft', inLeft).set('inRight', '?');
  if (leftId !== null) {
    focus(s, id);
    vars.mark('inLeft', 'found');
    yield* show(s, 7, `Back at ${value}: the longest path inside its left subtree has ${inLeft} edge${inLeft === 1 ? '' : 's'}`);
  }
  const inRight = yield* diameter(rightId, `${value}'s right child`, s);
  vars.set('through', through).set('inLeft', inLeft).set('inRight', inRight);
  if (rightId !== null) {
    focus(s, id);
    vars.mark('inRight', 'found');
    yield* show(s, 8, `Back at ${value}: the longest path inside its right subtree has ${inRight} edge${inRight === 1 ? '' : 's'}`);
  }

  const result = Math.max(through, inLeft, inRight);
  focus(s, id);
  tree.keep(id, 'done');
  calls.pop();
  calls.push(`diameter(${value}) → ${result}`);
  calls.mark(calls.length - 1, 'found');
  yield* show(
    s,
    9,
    leaf
      ? `A single node has no edges: diameter(${value}) = 0`
      : `diameter(${value}) = max(${through}, ${inLeft}, ${inRight}) = ${result}`,
  );
  calls.pop();
  return result;
}

function* height(id: string | null, s: Scene): Generator<Frame, number, void> {
  if (id === null) return 0;
  const { tree, visits, calls, vars } = s;
  const value = tree.value(id);
  const times = (s.count.get(id) ?? 0) + 1;
  s.count.set(id, times);
  s.total++;
  visits.setValue(id, times);
  calls.push(`height(${value})`);
  const hl = yield* height(tree.left(id), s);
  const hr = yield* height(tree.right(id), s);
  const h = 1 + Math.max(hl, hr);
  tree.pointer('h', id).mark(id, 'active');
  visits.mark(id, times > 1 ? 'bad' : 'active');
  vars.set('height visits', s.total).mark('height visits', 'active');
  const repeat = times > 1 && !s.shownRepeat;
  s.shownRepeat ||= repeat;
  yield* show(
    s,
    16,
    repeat
      ? `height(${value}) = 1 + max(${hl}, ${hr}) = ${h} again. This subtree was already measured, but nothing was kept, so it is walked a second time.`
      : `height(${value}) = 1 + max(${hl}, ${hr}) = ${h}${times > 1 ? `, visit number ${times} for ${value}` : ''}`,
  );
  calls.pop();
  return h;
}

function focus(s: Scene, id: string) {
  s.tree.pointer('node', id).mark(id, 'active');
}

export default trace;
