import type { Frame, TraceFn, Viz } from '@viz';

const LIMIT = 1500;

function* capped<R>(steps: Generator<Frame, R, void>): Generator<Frame, R, void> {
  let shown = 0;
  let last: Frame | null = null;
  for (;;) {
    const step = steps.next();
    if (step.done) {
      if (last) yield last;
      return step.value;
    }
    if (shown < LIMIT) {
      shown++;
      yield step.value;
    } else {
      last = step.value;
    }
  }
}

function* run({ nums }: { nums: number[] }, v: Viz): Generator<Frame, number[][], void> {
  const n = nums.length;
  const arr = v.array('nums', nums);
  const vars = v.vars();
  const foundSet = v.set('found  (sorted triplets)');
  const results: number[][] = [];
  const seenKeys = new Set<string>();
  let checks = 0;

  vars.set('checks', 0).set('duplicates', 0);
  let duplicates = 0;
  yield v.frame(3, `Try all ${ (n * (n - 1) * (n - 2)) / 6 } index triples i < j < k and keep distinct sorted hits in a set.`);

  for (let i = 0; i < n - 2; i++) {
    for (let j = i + 1; j < n - 1; j++) {
      for (let k = j + 1; k < n; k++) {
        const sum = nums[i] + nums[j] + nums[k];
        checks++;
        arr.pointer('i', i).pointer('j', j).pointer('k', k);
        vars.set('sum', sum).set('checks', checks).mark('checks', 'active');

        if (sum === 0) {
          const triple = [nums[i], nums[j], nums[k]].sort((a, b) => a - b);
          const key = `[${triple.join(', ')}]`;
          if (seenKeys.has(key)) {
            duplicates++;
            arr.mark([i, j, k], 'bad');
            foundSet.mark(key, 'bad');
            vars.set('duplicates', duplicates).mark('duplicates', 'bad');
            yield v.frame(11, `(${i}, ${j}, ${k}) sums to 0, but ${key} is already in found—duplicate work discarded.`);
          } else {
            seenKeys.add(key);
            results.push(triple);
            foundSet.add(key).mark(key, 'found');
            arr.mark([i, j, k], 'found');
            vars.mark('sum', 'found');
            yield v.frame(11, `${nums[i]} + ${nums[j]} + ${nums[k]} = 0 → sort to ${key} and add to found.`);
          }
        } else {
          arr.mark(i, 'active').mark([j, k], 'compare');
          vars.mark('sum', 'active');
          yield v.frame(8, `(${i}, ${j}, ${k}): ${nums[i]} + ${nums[j]} + ${nums[k]} = ${sum} ≠ 0.`);
        }
      }
    }
    arr.keep(i, 'done');
  }

  arr.pointer('i', null).pointer('j', null).pointer('k', null);
  vars.mark('checks', 'active');
  yield v.frame(
    16,
    `Finished ${checks} triple checks (${duplicates} duplicate zero-sum hit${duplicates === 1 ? '' : 's'} discarded); returning ${results.length} distinct triplet${results.length === 1 ? '' : 's'}.`,
    'aha',
  );
  return results;
}

const trace: TraceFn<{ nums: number[] }> = (input, v) => capped(run(input, v));

export default trace;
