import type { Frame, TraceFn } from '@viz';

const LIMIT = 1500;

const fmt = (xs: readonly number[]) => `[${xs.join(', ')}]`;
const plural = (count: number, word: string) => `${count} ${word}${count === 1 ? '' : 's'}`;

const trace: TraceFn<{ nums: number[] }> = function* ({ nums }, v) {
  const n = nums.length;
  const arr = v.array('nums', nums);
  const vars = v.vars();
  const grownArr = v.array('grown', []);
  const resultMap = v.map('result  (orderings of the numbers so far)');
  const nextMap = v.map('next');
  let result: number[][] = [[]];
  let frames = 0;
  let built = 0;
  let thrown = 0;

  function* show(line: number, note: string): Generator<Frame, void, void> {
    if (frames >= LIMIT) return;
    frames++;
    yield v.frame(line, note);
  }

  resultMap.set(0, []).mark(0, 'found');
  vars.set('lists built', 0).set('shorter lists thrown away', 0);
  yield* show(
    4,
    'Start from one empty ordering. Each round inserts the next number into every gap of every ordering built so far.',
  );

  for (let k = 0; k < n; k++) {
    const num = nums[k];
    const next: number[][] = [];
    arr.pointer('num', k).mark(k, 'active');
    for (let j = 0; j < k; j++) arr.keep(j, 'done');
    nextMap.clear();
    grownArr.setAll([]);
    vars.set('num', num);
    const gaps = k + 1;
    yield* show(
      6,
      result.length === 1
        ? `num = ${num}. next starts empty. The only ordering in result, ${fmt(result[0])}, has ${plural(gaps, 'gap')} for ${num}, so next will hold ${gaps}.`
        : `num = ${num}. next starts empty. Each of the ${result.length} orderings in result has ${gaps} gaps for ${num}, so next will hold ${result.length * gaps}.`,
    );

    for (let r = 0; r < result.length; r++) {
      const partial = result[r];
      for (let pos = 0; pos <= partial.length; pos++) {
        const grown = [...partial];
        grown.splice(pos, 0, num);
        next.push(grown);
        built++;
        const key = next.length - 1;
        grownArr.setAll(grown).mark(pos, 'active');
        resultMap.mark(r, 'compare');
        nextMap.set(key, [...grown]).mark(key, 'found');
        vars.set('pos', pos).set('lists built', built).mark('lists built', 'active');
        const where =
          partial.length === 0
            ? `Insert ${num} into the empty ordering`
            : pos === 0
              ? `Insert ${num} in front of ${fmt(partial)}`
              : pos === partial.length
                ? `Insert ${num} at the end of ${fmt(partial)}`
                : `Insert ${num} at position ${pos} of ${fmt(partial)}`;
        const shift = pos < partial.length && partial.length > 0 ? `, shifting ${plural(partial.length - pos, 'number')} right` : '';
        yield* show(10, `${where}${shift}: ${fmt(grown)} goes into next.`);
      }
    }

    const last = k === n - 1;
    if (k > 0) {
      thrown += result.length;
      vars.set('shorter lists thrown away', thrown).mark('shorter lists thrown away', 'bad');
    }
    for (let j = 0; j < result.length; j++) resultMap.mark(j, 'bad');
    const replaced = result;
    result = next;
    grownArr.setAll([]);
    arr.keep(k, 'done');
    yield* show(
      14,
      last
        ? k === 0
          ? `result = next: ${fmt(next[0])} is the only ordering of one number.`
          : replaced.length === 1
            ? `result = next: both orderings of ${fmt(nums)}. ${fmt(replaced[0])} had to stay in memory for the whole round, and only now is it dropped.`
            : `result = next: all ${next.length} orderings of ${fmt(nums)}. The ${replaced.length} shorter orderings of length ${k} had to stay in memory for the whole round, and only now are they dropped.`
        : k === 0
          ? `result = next. The empty ordering is dropped: it was only a stepping stone.`
          : replaced.length === 1
            ? `result = next. ${fmt(replaced[0])} is dropped: it is not an answer, only a stepping stone.`
            : `result = next. The ${replaced.length} orderings of length ${k} are dropped: none of them is an answer, they were only stepping stones.`,
    );
    resultMap.clear();
    next.forEach((g, j) => resultMap.set(j, [...g]));
    nextMap.clear();
  }

  arr.pointer('num', null);
  for (let j = 0; j < n; j++) arr.keep(j, null);
  for (let j = 0; j < result.length; j++) resultMap.mark(j, 'found');
  vars.mark('lists built', 'active');
  if (thrown) vars.mark('shorter lists thrown away', 'bad');
  const skipped = frames >= LIMIT ? 'The animation skipped the later insertions, which repeat the same pattern. ' : '';
  yield v.frame(
    16,
    `${skipped}${plural(built, 'list')} built for ${plural(result.length, 'ordering')}${thrown === 1 ? ', 1 of them a shorter stepping stone' : thrown ? `, ${thrown} of them shorter stepping stones` : ''}. At n = 6 that is 873 lists, 153 thrown away, and the last round holds all 120 orderings of length 5 at once, where the used[] search keeps a single path of at most 6 numbers.`,
  );
  return result;
};

export default trace;
