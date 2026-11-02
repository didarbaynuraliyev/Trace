import type { Frame, TraceFn, TreeHandle } from '@viz';

const LIMIT = 1500;

const trace: TraceFn<{ root: (number | null)[]; subRoot: (number | null)[] }> = function* (
  { root, subRoot },
  v,
) {
  const big = v.tree('root', root);
  const small = v.tree('subRoot', subRoot);
  const vars = v.vars();

  let tokensBuilt = 0;
  let frames = 0;
  const emit = function* (line: number, note: string): Generator<Frame, void, void> {
    if (frames < LIMIT) {
      frames++;
      yield v.frame(line, note);
    }
  };

  function serialize(tree: TreeHandle, id: string | null, countWork: boolean): string {
    const parts: string[] = [];
    function write(cur: string | null) {
      if (countWork) tokensBuilt++;
      if (cur === null) {
        parts.push(',#');
        return;
      }
      parts.push(`,${tree.value(cur)}`);
      write(tree.left(cur));
      write(tree.right(cur));
    }
    write(id);
    return parts.join('');
  }

  const target = serialize(small, small.root, false);
  vars.set('target', target).set('subtree tokens rebuilt', 0);
  yield* emit(3, `Serialize subRoot once: target = "${target}"`);

  function* checkAny(id: string | null): Generator<Frame, boolean, void> {
    if (id === null) return false;
    const val = big.value(id);
    big.pointer('node', id).mark(id, 'active');
    const s = serialize(big, id, true);
    vars.set('subtree tokens rebuilt', tokensBuilt).mark('subtree tokens rebuilt', 'bad');
    if (s === target) {
      big.keep(id, 'found');
      small.keep([...small.ids], 'found');
      yield* emit(12, `serialize(${val}) == target ("${s}"): match found!`);
      return true;
    }
    big.mark(id, 'bad');
    yield* emit(
      11,
      `Re-serialized whole subtree at ${val} ("${s}") ≠ target (${tokensBuilt} subtree tokens built so far)`,
    );
    const l = yield* checkAny(big.left(id));
    if (l) return true;
    return yield* checkAny(big.right(id));
  }

  const ans = yield* checkAny(big.root);
  big.pointer('node', null);
  vars.mark('subtree tokens rebuilt', 'bad');
  yield v.frame(
    4,
    `Return ${ans} after building ${tokensBuilt} tokens across repeated subtree serializations`,
  );
  return ans;
};

export default trace;
