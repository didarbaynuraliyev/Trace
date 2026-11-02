import type { Frame, LinkedHandle, TraceFn } from '@viz';

const letter = (i: number) => (i < 26 ? String.fromCharCode(65 + i) : `L${i}`);
const LIMIT = 1500;

function chainFrom(list: LinkedHandle, from: string | null): string[] {
  const out: string[] = [];
  for (let id = from; id !== null; id = list.next(id)) out.push(id);
  return out;
}

const trace: TraceFn<{ lists: number[][] }> = function* ({ lists }, v) {
  const k = lists.length;
  const list = v.linked('merged accumulator (top) + each incoming list');
  const vars = v.vars();

  let comparisons = 0;
  let frames = 0;
  const emit = function* (line: number, note: string): Generator<Frame, void, void> {
    if (frames < LIMIT) {
      frames++;
      yield v.frame(line, note);
    }
  };

  const heads: (string | null)[] = lists.map((vals, r) => {
    const ids = vals.map((val, c) => list.add(val, { row: r + 1, col: c }));
    ids.forEach((id, c) => list.setNext(id, ids[c + 1] ?? null));
    if (ids[0]) list.pointer(letter(r), ids[0]);
    return ids[0] ?? null;
  });

  let merged: string | null = null;
  vars.set('merged size', 0).set('comparisons', 0);
  yield* emit(3, 'Start merged = null and fold one list into merged at a time');

  for (let idx = 0; idx < k; idx++) {
    let a = merged;
    let b = heads[idx];
    list.pointer(letter(idx), null);
    yield* emit(
      5,
      `Fold list ${letter(idx)} into merged (current merged size = ${chainFrom(list, merged).length})`,
    );

    const nextChain: string[] = [];
    while (a !== null && b !== null) {
      comparisons++;
      const va = list.value(a) as number;
      const vb = list.value(b) as number;
      vars.set('comparisons', comparisons).mark('comparisons', 'bad');
      if (va <= vb) {
        list.mark(a, idx > 0 ? 'bad' : 'active').mark(b, 'compare');
        const nextA = list.next(a);
        if (nextChain.length > 0) list.setNext(nextChain[nextChain.length - 1], a);
        nextChain.push(a);
        yield* emit(
          15,
          `${va} ≤ ${vb}: re-walk ${va} from merged (${comparisons} comparisons)`,
        );
        a = nextA;
      } else {
        list.mark(b, 'active').mark(a, 'compare');
        const nextB = list.next(b);
        if (nextChain.length > 0) list.setNext(nextChain[nextChain.length - 1], b);
        nextChain.push(b);
        yield* emit(18, `${va} > ${vb}: splice ${vb} from list ${letter(idx)}`);
        b = nextB;
      }
    }

    const rest = a ?? b;
    if (nextChain.length > 0) list.setNext(nextChain[nextChain.length - 1], rest);
    for (let cur = rest; cur !== null; cur = list.next(cur)) nextChain.push(cur);

    merged = nextChain[0] ?? null;
    nextChain.forEach((id, c) => list.move(id, { row: 0, col: c }));
    list.pointer('merged', merged);
    vars.set('merged size', nextChain.length);
    yield* emit(24, `After list ${letter(idx)}, merged has ${nextChain.length} node${nextChain.length === 1 ? '' : 's'}`);
  }

  const finalIds = chainFrom(list, merged);
  finalIds.forEach((id) => list.keep(id, 'found'));
  const out = finalIds.map((id) => list.value(id) as number);
  if (comparisons > 0) vars.mark('comparisons', 'bad');
  yield v.frame(
    7,
    out.length
      ? `Return merged: ${out.join(' → ')} (${comparisons} comparisons; early lists get re-walked up to k − 1 times)`
      : 'Return null',
  );
  return out;
};

export default trace;
