import type { Frame, TraceFn } from '@viz';

type Pair = [number, number | null];

const LIMIT = 1500;

const trace: TraceFn<{ head: Pair[] }> = function* ({ head }, v) {
  const list = v.linked('original (top) and copy (bottom)');
  const originals = list.chain(head.map(([value]) => value), 0);
  head.forEach(([, target], i) => {
    if (target !== null) list.setRandom(originals[i], originals[target]);
  });
  const vars = v.vars();
  const index = new Map(originals.map((id, i) => [id, i]));
  const copyValue = new Map<string, number>();
  const show = (id: string | null) => (id === null ? 'null' : String(list.value(id)));

  let scans = 0;
  let frames = 0;
  const emit = function* (line: number, note: string): Generator<Frame, void, void> {
    if (frames < LIMIT) {
      frames++;
      yield v.frame(line, note);
    }
  };

  vars.set('scan steps', 0);
  const copies: string[] = [];
  let curr: string | null = originals[0] ?? null;
  list.pointer('curr', curr);
  yield* emit(3, 'Pass 1: clone the values and next chain first; we have no map for random targets');

  while (curr !== null) {
    const i = index.get(curr) as number;
    const copy = list.add(`${show(curr)}′`, { row: 1, col: i });
    copyValue.set(copy, list.value(curr) as number);
    if (copies.length > 0) list.setNext(copies[copies.length - 1], copy);
    copies.push(copy);
    list.mark(curr, 'active').mark(copy, 'active');
    yield* emit(6, `Append ${show(copy)} to the copy chain`);
    curr = list.next(curr);
    list.pointer('curr', curr);
  }

  curr = originals[0] ?? null;
  let copy: string | null = copies[0] ?? null;
  list.pointer('curr', curr).pointer('copy', copy);
  yield* emit(11, curr === null
    ? 'Empty list: Pass 2 has nothing to wire'
    : 'Pass 2: for every non-null random arrow, walk from head to count how far the target sits');

  while (curr !== null && copy !== null) {
    const target = list.random(curr);
    list.mark(curr, 'active').mark(copy, 'active');
    if (target !== null) {
      let scanOrig: string = originals[0];
      let scanCopy: string = copies[0];
      list.pointer('scanOrig', scanOrig).pointer('scanCopy', scanCopy);
      yield* emit(13, `Need copy of ${show(curr)}.random (${show(target)} at #${index.get(target)}): start scanning from head`);

      while (scanOrig !== target) {
        scans++;
        list.mark(scanOrig, 'bad').mark(scanCopy, 'bad');
        scanOrig = list.next(scanOrig) as string;
        scanCopy = list.next(scanCopy) as string;
        list.pointer('scanOrig', scanOrig).pointer('scanCopy', scanCopy);
        vars.set('scan steps', scans).mark('scan steps', 'bad');
        yield* emit(16, `Step scanOrig & scanCopy forward (${scans} scan step${scans === 1 ? '' : 's'})`);
      }

      list.setRandom(copy, scanCopy).mark(target, 'compare').mark(scanCopy, 'found');
      yield* emit(19, `Reached target #${index.get(target)}: set ${show(copy)}.random = ${show(scanCopy)}`);
      list.pointer('scanOrig', null).pointer('scanCopy', null);
    } else {
      yield* emit(12, `${show(curr)}.random is null, so no scan needed`);
    }
    list.keep(copy, 'done');
    curr = list.next(curr);
    copy = list.next(copy);
    list.pointer('curr', curr).pointer('copy', copy);
  }

  const position = new Map(copies.map((id, i) => [id, i]));
  const result = copies.map((id): Pair => {
    const target = list.random(id);
    return [copyValue.get(id) as number, target === null ? null : (position.get(target) as number)];
  });
  list.keep(copies, 'found');
  if (scans > 0) vars.mark('scan steps', 'bad');
  yield v.frame(
    24,
    copies.length === 0
      ? 'Return null'
      : `Return ${show(copies[0])} after ${scans} linear scan step${scans === 1 ? '' : 's'}`,
  );
  return result;
};

export default trace;
