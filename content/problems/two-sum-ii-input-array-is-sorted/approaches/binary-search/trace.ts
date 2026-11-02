import type { TraceFn } from '@viz';

const trace: TraceFn<{ numbers: number[]; target: number }> = function* ({ numbers, target }, v) {
  const n = numbers.length;
  const arr = v.array('numbers', numbers);
  const vars = v.vars();
  let checks = 0;
  vars.set('target', target).set('checks', 0);
  yield v.frame(3, 'Fix numbers[i] on the left and binary-search the sorted suffix i + 1 .. n − 1 for its partner.');

  for (let i = 0; i < n; i++) {
    let lo = i + 1;
    let hi = n - 1;
    arr.pointer('i', i).pointer('lo', lo <= hi ? lo : null).pointer('hi', lo <= hi ? hi : null).pointer('mid', null);
    arr.range(lo <= hi ? lo : null, hi);
    if (i > 0) {
      arr.mark(i, 'active');
      yield v.frame(
        5,
        `Move i to ${i} (${numbers[i]}) and reset hi all the way back to ${hi}—even if large values on the right were already too big.`,
      );
    }

    while (lo <= hi) {
      const mid = lo + ((hi - lo) >> 1);
      const sum = numbers[i] + numbers[mid];
      checks++;
      arr.pointer('lo', lo).pointer('hi', hi).pointer('mid', mid).range(lo, hi);
      arr.mark(i, 'active').mark(mid, 'compare');
      vars.set('sum', sum).set('checks', checks).mark('sum', 'active').mark('checks', 'active');

      if (sum === target) {
        arr.keep([i, mid], 'found').range(null);
        vars.mark('sum', 'found');
        yield v.frame(
          10,
          `mid = ${mid}: ${numbers[i]} + ${numbers[mid]} = ${target} after ${checks} probes. Return [${i + 1}, ${mid + 1}].`,
          'aha',
        );
        return [i + 1, mid + 1];
      }

      if (sum < target) {
        yield v.frame(13, `mid = ${mid}: ${numbers[i]} + ${numbers[mid]} = ${sum} < ${target}, so search right of ${mid} (lo = ${mid + 1}).`);
        lo = mid + 1;
      } else {
        yield v.frame(15, `mid = ${mid}: ${numbers[i]} + ${numbers[mid]} = ${sum} > ${target}, so search left of ${mid} (hi = ${mid - 1}).`);
        hi = mid - 1;
      }
    }
    arr.keep(i, 'done');
  }

  arr.pointer('i', null).pointer('lo', null).pointer('hi', null).pointer('mid', null).range(null);
  yield v.frame(19, 'No pair matched.');
  return [];
};

export default trace;
