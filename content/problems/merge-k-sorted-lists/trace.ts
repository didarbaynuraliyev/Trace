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
  const list = v.linked(k ? 'lists[0..k−1] (each active slot on its own row)' : 'lists');
  const slots = v.array(
    'lists[] heads',
    lists.map((arr, i) => `${letter(i)}:${arr[0] ?? 'null'}`),
  );
  const vars = v.vars();

  let frames = 0;
  const emit = function* (line: number, note: string, label?: string): Generator<Frame, void, void> {
    if (frames < LIMIT) {
      frames++;
      yield v.frame(line, note, label);
    }
  };

  if (k === 0) {
    yield* emit(3, 'lists.length == 0: nothing to merge');
    yield* emit(4, 'Return null');
    return [];
  }

  const heads: (string | null)[] = lists.map((vals, r) => {
    const ids = vals.map((val, c) => list.add(val, { row: r, col: c }));
    ids.forEach((id, c) => list.setNext(id, ids[c + 1] ?? null));
    if (ids[0]) list.pointer(letter(r), ids[0]);
    return ids[0] ?? null;
  });

  const show = (id: string | null) => (id === null ? 'null' : String(list.value(id)));
  const refreshSlot = (idx: number) => {
    slots.set(idx, `${letter(idx)}:${show(heads[idx])}`);
  };

  vars.set('step', 1).set('round', 0);
  yield* emit(
    6,
    `Pairwise divide and conquer: merge lists in rounds (step = 1, 2, 4, …) so every node participates in at most ⌈log₂ ${k}⌉ merges with O(1) extra space`,
  );

  let round = 0;
  let labelled = false;
  for (let step = 1; step < k; step *= 2) {
    round++;
    vars.set('round', round).set('step', step).mark('step', 'active');
    yield* emit(6, `Round ${round} (step = ${step}): pair slots (0, ${step}), (${step * 2}, ${step * 3}), …`);

    for (let i = 0; i + step < k; i += step * 2) {
      const j = i + step;
      slots.pointer('i', i).pointer('i+step', j).mark(i, 'active').mark(j, 'compare');
      yield* emit(
        8,
        `Merge lists[${i}] (${letter(i)}) and lists[${j}] (${letter(j)}) in place`,
      );

      let a = heads[i];
      let b = heads[j];
      const mergedIds: string[] = [];

      while (a !== null && b !== null) {
        const va = list.value(a) as number;
        const vb = list.value(b) as number;
        list.mark(a, 'active').mark(b, 'compare');
        if (va <= vb) {
          const nextA = list.next(a);
          if (mergedIds.length > 0) list.setNext(mergedIds[mergedIds.length - 1], a);
          mergedIds.push(a);
          yield* emit(19, `${va} ≤ ${vb}: append ${va} from ${letter(i)}`);
          a = nextA;
        } else {
          const nextB = list.next(b);
          if (mergedIds.length > 0) list.setNext(mergedIds[mergedIds.length - 1], b);
          mergedIds.push(b);
          yield* emit(22, `${va} > ${vb}: append ${vb} from ${letter(j)}`);
          b = nextB;
        }
      }

      const rest = a ?? b;
      if (mergedIds.length > 0) list.setNext(mergedIds[mergedIds.length - 1], rest);
      for (let cur = rest; cur !== null; cur = list.next(cur)) mergedIds.push(cur);

      heads[i] = mergedIds[0] ?? null;
      heads[j] = null;
      list.pointer(letter(j), null).pointer(letter(i), heads[i]);
      mergedIds.forEach((id, c) => list.move(id, { row: i, col: c }).mark(id, 'active'));
      refreshSlot(i);
      slots.set(j, `${letter(j)}:merged`).keep(j, 'muted').mark(i, 'found');

      const insight: boolean = !labelled;
      labelled = true;
      yield* emit(
        28,
        mergedIds.length
          ? `lists[${i}] now holds ${mergedIds.map(show).join(' → ')}; active list count shrinks without any heap`
          : `Both lists[${i}] and lists[${j}] were empty`,
        insight ? 'insight' : undefined,
      );
    }
  }

  slots.pointer('i', 0).pointer('i+step', null);
  const finalIds = chainFrom(list, heads[0]);
  finalIds.forEach((id, c) => list.move(id, { row: 0, col: c }).keep(id, 'found'));
  const out = finalIds.map((id) => list.value(id) as number);
  yield v.frame(
    11,
    out.length
      ? `Return lists[0]: ${out.join(' → ')} in ${round} round${round === 1 ? '' : 's'} and O(1) extra space`
      : 'All lists were empty: return null',
  );
  return out;
};

export default trace;
