import type { TraceFn } from '@viz';

type Pair = [number, number | null];

const trace: TraceFn<{ head: Pair[] }> = function* ({ head }, v) {
  const list = v.linked('woven list: originals (top) and copies (bottom)');
  const originals = list.chain(head.map(([value]) => value), 0);
  head.forEach(([, target], i) => {
    if (target !== null) list.setRandom(originals[i], originals[target]);
  });
  const index = new Map(originals.map((id, i) => [id, i]));
  const copyValue = new Map<string, number>();
  const show = (id: string | null) => (id === null ? 'null' : String(list.value(id)));

  if (originals.length === 0) {
    yield v.frame(3, 'head is null: nothing to copy');
    yield v.frame(4, 'Return null');
    return [];
  }

  let curr: string | null = originals[0];
  list.pointer('curr', curr);
  yield v.frame(6, 'Pass 1 (weave): insert each copy right after its original so X.next always answers "where is X\'s copy?" with O(1) extra space');

  while (curr !== null) {
    const i = index.get(curr) as number;
    const oldNext = list.next(curr);
    const copy = list.add(`${show(curr)}′`, { row: 1, col: i });
    copyValue.set(copy, list.value(curr) as number);
    list.setNext(copy, oldNext).setNext(curr, copy);
    list.mark(curr, 'active').mark(copy, 'active');
    yield v.frame(
      9,
      `Weave ${show(copy)} right after ${show(curr)}${oldNext === null ? '' : ` and before ${show(oldNext)}`}`,
    );
    curr = oldNext;
    list.pointer('curr', curr);
  }
  yield v.frame(6, 'Pass 1 complete: the single list alternates A → A′ → B → B′ → … with no hash map');

  curr = originals[0];
  list.pointer('curr', curr);
  yield v.frame(11, 'Pass 2 (randoms): for every original curr, its copy is curr.next and its random target\'s copy is curr.random.next');

  let labelled = false;
  while (curr !== null) {
    const copy = list.next(curr) as string;
    const target = list.random(curr);
    list.mark(curr, 'active').mark(copy, 'active');
    if (target !== null) {
      const targetCopy = list.next(target) as string;
      list.setRandom(copy, targetCopy);
      list.mark(target, 'compare').mark(targetCopy, 'found');
      const insight: boolean = !labelled;
      labelled = true;
      yield v.frame(
        13,
        `${show(curr)}.random is ${show(target)} at #${index.get(target)}, so ${show(copy)}.random = ${show(target)}.next = ${show(targetCopy)}`,
        insight ? 'insight' : undefined,
      );
    } else {
      yield v.frame(12, `${show(curr)}.random is null, so ${show(copy)}.random stays null`);
    }
    curr = list.next(copy);
    list.pointer('curr', curr);
  }

  const copyHead = list.next(originals[0]) as string;
  curr = originals[0];
  list.pointer('curr', curr).pointer('copyHead', copyHead);
  yield v.frame(16, `Pass 3 (unweave): remember copyHead = ${show(copyHead)}, then split originals and copies apart`);

  const copies: string[] = [];
  while (curr !== null) {
    const copy = list.next(curr) as string;
    copies.push(copy);
    const nextOrig = list.next(copy);
    const nextCopy = nextOrig === null ? null : list.next(nextOrig);
    list.setNext(curr, nextOrig).setNext(copy, nextCopy);
    list.mark(curr, 'active').mark(copy, 'active').keep(copy, 'done');
    yield v.frame(
      20,
      `Restore ${show(curr)}.next = ${show(nextOrig)} and link ${show(copy)}.next = ${show(nextCopy)}`,
    );
    curr = nextOrig;
    list.pointer('curr', curr);
  }

  list.pointer('copyHead', null);
  const position = new Map(copies.map((id, i) => [id, i]));
  const result = copies.map((id): Pair => {
    const target = list.random(id);
    return [copyValue.get(id) as number, target === null ? null : (position.get(target) as number)];
  });
  list.keep(copies, 'found');
  yield v.frame(
    22,
    `Return ${show(copyHead)}: original list is restored on top, deep copy is separated below using O(1) extra space`,
  );
  return result;
};

export default trace;
