import type { TraceFn } from '@viz';

type Pair = [number, number | null];

const trace: TraceFn<{ head: Pair[] }> = function* ({ head }, v) {
  const list = v.linked('original (top) and copy (bottom)');
  const originals = list.chain(head.map(([value]) => value), 0);
  head.forEach(([, target], i) => {
    if (target !== null) list.setRandom(originals[i], originals[target]);
  });
  const copies = v.map('copies  (original → copy)');
  const index = new Map(originals.map((id, i) => [id, i]));
  const copyOf = new Map<string, string>();
  const copyValue = new Map<string, number>();
  const show = (id: string) => String(list.value(id));
  const key = (id: string) => `${show(id)} at #${index.get(id)}`;

  yield v.frame(3, 'Pass 1 creates every copy, pass 2 wires their arrows. The map remembers which copy belongs to which original');

  let curr: string | null = originals[0] ?? null;
  list.pointer('curr', curr);
  yield v.frame(4, curr === null ? 'head is null, so there is nothing to copy' : 'Pass 1: curr walks the original list');
  while (curr !== null) {
    const i = index.get(curr) as number;
    const copy = list.add(`${show(curr)}′`, { row: 1, col: i });
    copyOf.set(curr, copy);
    copyValue.set(copy, list.value(curr) as number);
    copies.set(key(curr), `${show(curr)}′ at #${i}`).mark(key(curr), 'active');
    list.mark(curr, 'active').mark(copy, 'active');
    yield v.frame(5, i === 0
      ? `Create ${show(curr)}′ and remember ${show(curr)} → ${show(curr)}′. No arrows yet: a random target may not have a copy yet`
      : `Create ${show(curr)}′ and remember ${show(curr)} → ${show(curr)}′`);
    curr = list.next(curr);
    list.pointer('curr', curr);
  }
  if (originals.length) yield v.frame(4, 'curr is null: every original has a copy, but the copies are still unconnected');

  curr = originals[0] ?? null;
  list.pointer('curr', curr);
  yield v.frame(7, curr === null
    ? 'Pass 2 has nothing to walk either'
    : 'Pass 2: walk the originals again and copy each arrow through the map');
  let labelled = false;
  while (curr !== null) {
    const i = index.get(curr) as number;
    const copy = copyOf.get(curr) as string;
    list.pointer('copy', copy).mark(curr, 'active').mark(copy, 'active');
    copies.mark(key(curr), 'active');
    yield v.frame(8, `Look up ${show(curr)} in the map: its copy is ${show(copy)}`);

    const next = list.next(curr);
    const nextCopy = next === null ? null : (copyOf.get(next) as string);
    list.setNext(copy, nextCopy);
    if (next !== null && nextCopy !== null) {
      copies.mark(key(next), 'active');
      list.mark(next, 'compare').mark(nextCopy, 'found');
    }
    yield v.frame(9, next === null
      ? `${show(curr)}.next is null, so ${show(copy)}.next stays null`
      : `${show(curr)}.next is ${show(next)}, so ${show(copy)}.next = map[${show(next)}] = ${show(nextCopy as string)}`);

    const random = list.random(curr);
    const randomCopy = random === null ? null : (copyOf.get(random) as string);
    list.setRandom(copy, randomCopy);
    if (random !== null && randomCopy !== null) {
      copies.mark(key(random), 'active');
      list.mark(random, 'compare').mark(randomCopy, 'found');
    }
    const ahead = random !== null && (index.get(random) as number) > i;
    yield v.frame(10, random === null
      ? `${show(curr)}.random is null, so ${show(copy)}.random stays null`
      : `${show(curr)}.random is ${key(random)}, so ${show(copy)}.random = ${show(randomCopy as string)}${ahead ? ', which already exists thanks to pass 1' : ''}`,
    !labelled && random !== null ? 'insight' : undefined);
    labelled ||= random !== null;

    list.keep(copy, 'done');
    curr = next;
    list.pointer('curr', curr);
  }
  list.pointer('copy', null);
  if (originals.length) yield v.frame(7, 'curr is null: every copy has its next and random arrows');

  const copyHead = originals.length ? (copyOf.get(originals[0]) as string) : null;
  const order: string[] = [];
  for (let id = copyHead; id !== null; id = list.next(id)) order.push(id);
  const position = new Map(order.map((id, i) => [id, i]));
  const result = order.map((id): Pair => {
    const target = list.random(id);
    return [copyValue.get(id) as number, target === null ? null : (position.get(target) as number)];
  });
  list.keep(order, 'found');
  yield v.frame(12, copyHead === null
    ? 'copies.get(null) is null, so the copy of an empty list is null'
    : `Return ${show(copyHead)}: the bottom row has the same values and arrows as the top, built only from new nodes`);
  return result;
};

export default trace;
