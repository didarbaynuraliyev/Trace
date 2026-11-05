import type { Frame, TraceFn } from '@viz';

const LIMIT = 1500;

const fmt = (xs: readonly number[]) => `[${xs.join(', ')}]`;
const plural = (count: number, word: string) => `${count} ${word}${count === 1 ? '' : 's'}`;

const trace: TraceFn<{ nums: number[] }> = function* ({ nums }, v) {
  const n = nums.length;
  const arr = v.array('nums', nums);
  const vars = v.vars();
  const subset = v.array('subset  (the copy being built)', []);
  const found = v.map('result');
  const result: number[][] = [];
  let frames = 0;
  let copies = 0;
  let written = 0;

  function* show(line: number, note: string): Generator<Frame, void, void> {
    if (frames >= LIMIT) return;
    frames++;
    yield v.frame(line, note);
  }

  result.push([]);
  found.set(0, []).mark(0, 'found');
  vars.set('lists copied', 0).set('numbers written', 0);
  yield* show(4, 'Start with the empty subset: it is the only subset of zero numbers.');

  for (let k = 0; k < n; k++) {
    const num = nums[k];
    const size = result.length;
    arr.pointer('num', k).mark(k, 'active');
    for (let j = 0; j < k; j++) arr.keep(j, 'done');
    vars.set('num', num).set('size', size);
    for (let j = 0; j < size; j++) found.mark(j, 'compare');
    subset.setAll([]);
    yield* show(
      6,
      size === 1
        ? `num = ${num}. The only subset so far is [], the one subset of no numbers. It gets a twin with ${num} added; size = 1 stops the loop before it reaches the twin.`
        : `num = ${num}. The ${size} subsets so far are every subset of ${fmt(nums.slice(0, k))}. Each gets a twin with ${num} added; size = ${size} stops the loop before it reaches the twins.`,
    );

    for (let i = 0; i < size; i++) {
      const detailed = copies < 2;
      const source = result[i];
      const copy = [...source];
      subset.setAll(copy);
      vars.set('i', i);
      if (detailed) {
        found.mark(i, 'compare');
        subset.mark(
          copy.map((_, j) => j),
          'compare',
        );
        vars.set('numbers written', written + copy.length).mark('numbers written', 'active');
        yield* show(
          8,
          copy.length
            ? `Copy result[${i}] = ${fmt(source)}: ${copy.length} number${copy.length === 1 ? '' : 's'} written into a new list.`
            : `Copy result[${i}] = []: a new empty list, nothing to write yet.`,
        );
      }
      copy.push(num);
      subset.push(num);
      copies++;
      written += copy.length;
      result.push(copy);
      const key = result.length - 1;
      found.set(key, [...copy]).mark(key, 'found').mark(i, 'compare');
      subset.mark(copy.length - 1, 'active');
      vars.set('lists copied', copies).set('numbers written', written).mark('lists copied', 'active');
      yield* show(
        10,
        detailed
          ? `Add ${num} and store ${fmt(copy)} as result[${key}]. It is a new subset, so this copy is never undone or thrown away.`
          : `Copy result[${i}] = ${fmt(source)}, add ${num}, store ${fmt(copy)} as result[${key}].`,
      );
    }

    for (let j = 0; j < result.length; j++) found.mark(j, j < size ? 'done' : 'found');
    subset.setAll([]);
    arr.keep(k, 'done');
    yield* show(
      5,
      `Round for ${num} done: ${result.length} subsets, ${size} without ${num} and ${size} with it. That is every subset of ${fmt(nums.slice(0, k + 1))}.`,
    );
  }

  arr.pointer('num', null);
  for (let j = 0; j < n; j++) arr.keep(j, null);
  vars.mark('lists copied', 'active').mark('numbers written', 'active');
  const skipped = frames >= LIMIT ? 'The animation skipped the later copies, which repeat the same pattern. ' : '';
  yield v.frame(
    13,
    `${skipped}${result.length} subsets from ${copies} ${copies === 1 ? 'copy' : 'copies'}, which wrote ${plural(written, 'number')}: exactly what the answer holds. Nothing was undone or thrown away; take-or-skip backtracking needs ${2 * result.length - 1} calls and undoes ${plural(copies, 'append')} for the same answer.`,
  );
  return result;
};

export default trace;
