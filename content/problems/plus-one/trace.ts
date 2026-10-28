import type { TraceFn } from '@viz';

const trace: TraceFn<{ digits: number[] }> = function* ({ digits }, v) {
  const n = digits.length;
  const arr = v.array('digits  (most significant first)', digits);
  const vars = v.vars();
  vars.set('carry', 1);
  yield v.frame(3, `Adding 1 works like on paper: start at the last digit with a carry of 1 and move left only while the carry survives.`);

  let labelled = false;
  for (let i = n - 1; i >= 0; i--) {
    const d = digits[i];
    arr.pointer('i', i).mark(i, 'active');
    vars.set('i', i);
    if (d < 9) {
      yield v.frame(4, `${d} < 9, so ${d} + 1 fits in this position without a new carry`);
      digits[i] = d + 1;
      arr.set(i, d + 1).mark(i, 'found');
      vars.set('carry', 0).mark('carry', 'found');
      yield v.frame(
        6,
        i > 0
          ? `digits[${i}] becomes ${d + 1} and the carry is used up. Every digit to the left stays exactly as it was, so return right away.`
          : `digits[0] becomes ${d + 1} and the carry is used up, so return the array`,
      );
      return digits;
    }
    yield v.frame(4, `digits[${i}] is 9, and 9 + 1 = 10 does not fit in one digit`);
    digits[i] = 0;
    arr.set(i, 0).keep(i, 'done').mark(i, 'bad');
    vars.mark('carry', 'active');
    const insight = !labelled;
    labelled = true;
    yield v.frame(
      8,
      insight
        ? `So this position becomes 0 and the 1 carries into the next digit to the left. Only a 9 passes the carry on, so the loop continues.`
        : `Another 9: it becomes 0 and the carry moves one more step left`,
      insight ? 'insight' : undefined,
    );
  }

  arr.pointer('i', null);
  const result = new Array<number>(n + 1).fill(0);
  const out = v.array('result', result);
  yield v.frame(10, `Every digit was 9 and turned into 0, and the carry is still 1. The answer needs one more digit than the input, so make an array of length ${n + 1}.`);
  result[0] = 1;
  out.set(0, 1).mark(0, 'found');
  vars.set('carry', 0);
  yield v.frame(11, `The new leading digit is the carry: 1 followed by ${n} zero${n === 1 ? '' : 's'}`);
  return result;
};

export default trace;
