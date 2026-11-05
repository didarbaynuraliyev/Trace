import type { Frame, TraceFn } from '@viz';

const LIMIT = 1500;

const fmt = (xs: readonly number[]) => `[${xs.join(', ')}]`;
const binary = (mask: number, n: number) => mask.toString(2).padStart(n, '0');
const plural = (count: number, word: string) => `${count} ${word}${count === 1 ? '' : 's'}`;
const allBits = (n: number) => (n === 1 ? 'the only bit' : n === 2 ? 'both bits' : `all ${n} bits`);
const listing = (xs: readonly number[]) =>
  xs.length <= 1 ? `${xs.join('')}` : `${xs.slice(0, -1).join(', ')} and ${xs[xs.length - 1]}`;

const trace: TraceFn<{ nums: number[] }> = function* ({ nums }, v) {
  const n = nums.length;
  const total = 2 ** n;
  const arr = v.array('nums', nums);
  const bits = v.array('bit i of mask  (bit 0 is the rightmost binary digit)', nums.map(() => 0));
  const subset = v.array('subset', []);
  const vars = v.vars();
  const found = v.map('result');
  const result: number[][] = [];
  let frames = 0;
  let tests = 0;
  let zeros = 0;

  function* show(line: number, note: string, label?: string): Generator<Frame, void, void> {
    if (frames >= LIMIT) return;
    frames++;
    yield v.frame(line, note, label);
  }

  vars.set('mask', 0).set('bit tests', 0).set('tests that found a 0', 0);
  yield* show(
    5,
    `Count mask from 0 to 2^${n} − 1 = ${total - 1}. Bit i of mask answers "is nums[i] in?", so every mask is one subset, and every subset is one mask.`,
  );

  for (let mask = 0; mask < total; mask++) {
    const detailed = mask < 2;
    const current: number[] = [];
    const ones: number[] = [];
    const nought: number[] = [];
    subset.setAll([]);
    bits.setAll(nums.map((_, i) => (mask >> i) & 1));
    vars.set('mask', `${mask} = ${binary(mask, n)}₂`).mark('mask', 'active');
    if (detailed) {
      yield* show(
        6,
        mask === 0
          ? `mask = 0: every bit is 0. Start an empty subset; the loop below still tests ${allBits(n)}.`
          : `mask = ${mask} = ${binary(mask, n)}₂. Start a new empty subset and test ${n === 1 ? 'its only bit' : `${allBits(n)} again, from bit 0`}.`,
      );
    }

    for (let i = 0; i < n; i++) {
      tests++;
      const one = ((mask >> i) & 1) === 1;
      if (one) {
        current.push(nums[i]);
        subset.push(nums[i]);
        ones.push(i);
      } else {
        zeros++;
        nought.push(i);
      }
      if (!detailed) continue;
      vars.set('bit tests', tests).set('tests that found a 0', zeros);
      arr.pointer('i', i);
      bits.pointer('i', i);
      if (one) {
        arr.mark(i, 'found');
        bits.mark(i, 'found');
        subset.mark(current.length - 1, 'active');
        vars.mark('bit tests', 'active');
        yield* show(9, `Bit ${i} is 1, so nums[${i}] = ${nums[i]} is in: subset ${fmt(current)}.`);
      } else {
        arr.mark(i, 'muted');
        bits.mark(i, 'bad');
        vars.mark('tests that found a 0', 'bad');
        yield* show(
          8,
          zeros === 1
            ? `Bit ${i} is 0, so nums[${i}] = ${nums[i]} stays out. The test adds nothing, but it still has to run.`
            : `Bit ${i} is 0: nums[${i}] = ${nums[i]} stays out.`,
        );
      }
    }
    arr.pointer('i', null);
    bits.pointer('i', null);
    vars.set('bit tests', tests).set('tests that found a 0', zeros);

    if (!detailed) {
      bits.mark(ones, 'found').mark(nought, 'bad');
      arr.mark(ones, 'found').mark(nought, 'muted');
      vars.mark('bit tests', 'active');
      if (nought.length) vars.mark('tests that found a 0', 'bad');
      const taken = ones.length
        ? `${ones.length === 1 ? 'Bit' : 'Bits'} ${listing(ones)} ${ones.length === 1 ? 'is' : 'are'} 1, so take ${listing(ones.map((i) => nums[i]))}`
        : 'No bit is 1';
      const empty = nought.length ? `; ${plural(nought.length, 'test')} found a 0 and added nothing` : '';
      yield* show(
        8,
        mask === 3
          ? `mask = 3 = ${binary(3, n)}₂ differs from 2 only in bit 0, yet ${allBits(n)} are tested again: masks share no work. ${taken}${empty}.`
          : `mask = ${mask} = ${binary(mask, n)}₂: test ${allBits(n)}. ${taken}${empty}.`,
      );
    }

    result.push(current);
    const k = result.length - 1;
    found.set(k, [...current]).mark(k, 'found');
    subset.mark(
      current.map((_, j) => j),
      'found',
    );
    yield* show(12, `Store ${fmt(current)}: subset ${result.length} of ${total}.`);
  }

  vars.mark('bit tests', 'active').mark('tests that found a 0', 'bad');
  const skipped = frames >= LIMIT ? 'The animation skipped the later masks, which repeat the same pattern. ' : '';
  yield v.frame(
    14,
    `${skipped}${total} masks gave ${total} subsets after ${plural(tests, 'bit test')}, ${n} per mask, and ${zeros} of them found a 0. Take-or-skip backtracking reaches the same subsets with ${2 * total - 1} calls; at n = 10 it is 10,240 tests against 2,047 calls.`,
  );
  return result;
};

export default trace;
