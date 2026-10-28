import type { TraceFn } from '@viz';

const trace: TraceFn<{ numbers: number[]; target: number }> = function* ({ numbers, target }, v) {
  const arr = v.array('numbers', numbers);
  const vars = v.vars();
  let l = 0;
  let r = numbers.length - 1;
  let labelled = false;
  vars.set('target', target);
  arr.pointer('l', l).pointer('r', r).range(l, r);
  yield v.frame(4, 'l starts at the smallest value and r at the largest. The shaded window is every position that can still be part of the answer.');

  while (l < r) {
    const sum = numbers[l] + numbers[r];
    vars.set('sum', sum).mark('sum', 'active');
    arr.mark([l, r], 'active');
    yield v.frame(6, `sum = ${numbers[l]} + ${numbers[r]} = ${sum}`);

    if (sum === target) {
      arr.keep([l, r], 'found');
      vars.mark('sum', 'found');
      yield v.frame(8, `${sum} is the target, so the answer is [${l + 1}, ${r + 1}] (positions counted from 1).`, 'aha');
      return [l + 1, r + 1];
    }

    const label = labelled ? undefined : 'insight';
    labelled = true;
    if (sum < target) {
      arr.keep(l, 'muted');
      l++;
      arr.pointer('l', l).range(l, r).mark(l - 1, 'bad');
      yield v.frame(11, `${sum} < ${target}. Even the largest value left (${numbers[r]}) is not enough for ${numbers[l - 1]}, so ${numbers[l - 1]} is in no pair. Drop it.`, label);
    } else {
      arr.keep(r, 'muted');
      r--;
      arr.pointer('r', r).range(l, r).mark(r + 1, 'bad');
      yield v.frame(13, `${sum} > ${target}. Even the smallest value left (${numbers[l]}) is too much for ${numbers[r + 1]}, so ${numbers[r + 1]} is in no pair. Drop it.`, label);
    }
  }

  yield v.frame(16, 'The pointers met without finding a pair.');
  return [];
};

export default trace;
