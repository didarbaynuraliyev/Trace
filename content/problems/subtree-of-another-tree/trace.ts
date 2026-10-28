import type { Frame, SeqHandle, TraceFn, TreeHandle, Viz } from '@viz';

type Tree = (number | null)[];
type Spot = { side: 'left' | 'right'; parent: number } | null;

interface Scene {
  v: Viz;
  big: TreeHandle;
  small: TreeHandle;
  calls: SeqHandle;
  touchedBig: string[];
  touchedSmall: string[];
  rootMatched: boolean;
  shownInsight: boolean;
}

const trace: TraceFn<{ root: Tree; subRoot: Tree }> = function* ({ root, subRoot }, v) {
  const big = v.tree('root', root);
  const small = v.tree('subRoot', subRoot);
  const calls = v.stack('call stack');
  const scene: Scene = { v, big, small, calls, touchedBig: [], touchedSmall: [], rootMatched: false, shownInsight: false };
  yield v.frame(3, 'Any node of root could be the top of a copy of subRoot. Try them one by one, from the top down');
  const found = yield* search(big.root, true, scene);
  big.pointer('root', null);
  const line = big.root === null ? 4 : scene.rootMatched ? 7 : 9;
  yield v.frame(line, found ? 'An exact copy of subRoot was found: return true' : 'No node of root starts an exact copy of subRoot: return false');
  return found;
};

function* search(id: string | null, top: boolean, s: Scene): Generator<Frame, boolean, void> {
  const { v, big, small, calls } = s;
  if (id === null) return false;
  const value = big.value(id);
  const leftId = big.left(id);
  const rightId = big.right(id);
  const leaf = leftId === null && rightId === null;
  calls.push(`isSubtree(${value})`);
  big.pointer('root', id).mark(id, 'active');
  yield v.frame(6, `Could a copy of subRoot start at ${value}? Compare both trees from here in lockstep`);
  s.touchedBig = [];
  s.touchedSmall = [];
  const match = yield* same(id, small.root, null, s);
  big.pointer('a', null).pointer('root', id).mark(id, 'active');
  small.pointer('b', null);
  if (match) {
    s.rootMatched = top;
    big.keep(subtree(big, id), 'found');
    small.keep(subtree(small, small.root), 'found');
    settle(true, s);
    yield v.frame(7, `Every position matched, so the subtree under ${value} is an exact copy of subRoot`);
    calls.pop();
    return true;
  }
  if (leaf) settle(false, s);
  const insight = !s.shownInsight;
  s.shownInsight = true;
  yield v.frame(
    9,
    leaf
      ? `No copy starts at ${value}, and ${value} is a leaf, so there is nothing below it to search`
      : `No copy starts at ${value}. The copy could still be deeper, so search its left subtree, then its right`,
    insight ? 'insight' : undefined,
  );
  big.keep(s.touchedBig, null).keep(id, 'done');
  small.keep(s.touchedSmall, null);
  if (leaf) {
    calls.pop();
    return false;
  }
  return yield* children(id, leftId, rightId, s);
}

function* children(id: string, leftId: string | null, rightId: string | null, s: Scene): Generator<Frame, boolean, void> {
  const { v, big, calls } = s;
  const value = big.value(id);
  const left = yield* search(leftId, false, s);
  big.pointer('root', id).mark(id, 'active');
  if (left) {
    big.keep(subtree(big, rightId), 'muted');
    settle(true, s);
    yield v.frame(9, `Found inside the left subtree of ${value}, so || never searches the right subtree`);
    calls.pop();
    return true;
  }
  if (rightId !== null) {
    yield v.frame(9, leftId === null ? `${value} has no left subtree. Search the right subtree` : `No copy in the left subtree of ${value}. Search the right subtree`);
  }
  const right = yield* search(rightId, false, s);
  big.pointer('root', id).mark(id, 'active');
  settle(right, s);
  yield v.frame(
    9,
    right ? `Found inside the right subtree of ${value}: return true` : `Neither subtree of ${value} holds a copy: return false`,
  );
  calls.pop();
  return right;
}

function* same(a: string | null, b: string | null, spot: Spot, s: Scene): Generator<Frame, boolean, void> {
  const { v, big, small, calls } = s;
  const name = (tree: TreeHandle, id: string | null) => (id === null ? 'null' : String(tree.value(id)));
  calls.push(`sameTree(${name(big, a)}, ${name(small, b)})`);
  big.pointer('a', a);
  small.pointer('b', b);
  if (a !== null) s.touchedBig.push(a);
  if (b !== null) s.touchedSmall.push(b);
  if (a === null && b === null) {
    settle(true, s);
    yield v.frame(14, `Neither tree has a ${spot?.side} child under ${spot?.parent}: the shapes agree here`);
    calls.pop();
    return true;
  }
  if (a === null || b === null || big.value(a) !== small.value(b)) {
    if (a !== null) big.keep(a, 'bad');
    if (b !== null) small.keep(b, 'bad');
    settle(false, s);
    yield v.frame(17, mismatch(a, b, spot, s));
    calls.pop();
    return false;
  }
  const value = big.value(a) as number;
  big.keep(a, 'found');
  small.keep(b, 'found');
  const here = spot ? `Both ${spot.side} children under ${spot.parent} hold ${value}` : `Both tops hold ${value}`;
  yield v.frame(19, `${here}. Next compare their left children`);
  const leftSame = yield* same(big.left(a), small.left(b), { side: 'left', parent: value }, s);
  big.pointer('a', a);
  small.pointer('b', b);
  if (!leftSame) {
    settle(false, s);
    yield v.frame(19, `The left sides under ${value} differ, so && skips the right sides`);
    calls.pop();
    return false;
  }
  yield v.frame(19, `The left sides under ${value} match. Now compare the right children`);
  const rightSame = yield* same(big.right(a), small.right(b), { side: 'right', parent: value }, s);
  big.pointer('a', a);
  small.pointer('b', b);
  settle(rightSame, s);
  yield v.frame(19, rightSame ? `Everything under ${value} matches` : `The right sides under ${value} differ`);
  calls.pop();
  return rightSame;
}

function mismatch(a: string | null, b: string | null, spot: Spot, s: Scene): string {
  const { big, small } = s;
  const at = spot ? `Under ${spot.parent}, ` : '';
  const what = spot ? `a ${spot.side} child` : 'a node';
  if (a === null) return `${at}subRoot has ${what} ${small.value(b!)} but root has none: the shapes differ`;
  if (b === null) return `${at}root has ${what} ${big.value(a)} but subRoot has none: the shapes differ`;
  const pair = spot ? `the ${spot.side} children are ${big.value(a)} and ${small.value(b)}` : `${big.value(a)} ≠ ${small.value(b)}`;
  return `${at}${pair}: the values differ`;
}

function settle(result: boolean, s: Scene) {
  const top = s.calls.pop();
  s.calls.push(`${top} → ${result}`);
  s.calls.mark(s.calls.length - 1, result ? 'found' : 'bad');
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
