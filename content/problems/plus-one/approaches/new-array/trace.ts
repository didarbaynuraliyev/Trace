import type { TraceFn } from '@viz';

const list = (values: number[]) =>
  values.length <= 12 ? `[${values.join(', ')}]` : `[${values.slice(0, 4).join(', ')}, …, ${values.slice(-4).join(', ')}] (${values.length} digits)`;

const trace: TraceFn<{ digits: number[] }> = function* ({ digits }, v) {
  const n = digits.length;
  const arr = v.array('digits', digits);
  const result = new Array<number>(n + 1).fill(0);
  const out = v.array('result  (one spare slot in front)', result);
  const vars = v.vars();
  let written = 0;
  vars.set('digits written', 0);
  out.keep(0, 'muted');
  yield v.frame(
    4,
    `Allocate a new array of length ${n + 1}: one slot per digit, plus a spare slot in front in case the sum grows by a digit. It is allocated even if it won't be needed.`,
  );

  let carry = 1;
  vars.set('carry', carry);
  yield v.frame(5, 'Adding 1 is the same as starting with a carry of 1 into the last digit.');

  let explainedWaste = false;
  for (let i = n - 1; i >= 0; i--) {
    const before = carry;
    const total = digits[i] + carry;
    result[i + 1] = total % 10;
    carry = Math.floor(total / 10);
    written++;
    arr.pointer('i', i).mark(i, 'active');
    out.set(i + 1, total % 10).mark(i + 1, before === 0 ? 'bad' : 'active');
    vars.set('total', total).set('carry', carry).set('digits written', written).mark('digits written', 'active');
    let note: string;
    if (before === 0) {
      note = explainedWaste
        ? `Copy ${digits[i]} into result[${i + 1}]`
        : `digits[${i}] + 0 = ${total}: the carry is gone, so this digit can't change, yet the loop still copies it, and every digit to its left, into the new array`;
      explainedWaste = true;
    } else if (carry === 1) {
      note = `digits[${i}] + 1 = ${total}: write 0 into result[${i + 1}] and carry 1 to the left`;
    } else {
      note = `digits[${i}] + 1 = ${total}: write ${total} into result[${i + 1}], and the carry is used up`;
    }
    yield v.frame(before === 0 ? 8 : 9, note);
  }
  arr.pointer('i', null);

  let trailingNines = 0;
  while (trailingNines < n && digits[n - 1 - trailingNines] === 9) trailingNines++;
  const looked = Math.min(trailingNines + 1, n);

  if (carry === 0) {
    vars.mark('carry', 'compare');
    yield v.frame(11, 'carry is 0, so the sum has as many digits as the input and the spare front slot stays 0');
    const answer = result.slice(1);
    written += n;
    out.keep(
      Array.from({ length: n }, (_, k) => k + 1),
      'found',
    );
    vars.set('digits written', written).mark('digits written', 'bad');
    yield v.frame(
      12,
      `Copy result[1..${n}] into a second new array and return ${list(answer)}: ${written} digit${written === 1 ? '' : 's'} written and two arrays allocated. Carrying from the right ${
        looked < n ? `would look at only ${looked} digit${looked === 1 ? '' : 's'} and allocate nothing.` : 'would visit the same digits but allocate nothing.'
      }`,
    );
    return answer;
  }

  vars.mark('carry', 'active');
  yield v.frame(11, 'carry is still 1: every digit was 9, so the sum is one digit longer than the input');
  result[0] = 1;
  written++;
  out.keep(0, null).set(0, 1);
  out.keep(
    Array.from({ length: n + 1 }, (_, k) => k),
    'found',
  );
  vars.set('carry', 0).set('digits written', written);
  yield v.frame(14, 'The carry becomes the new leading digit, so the spare slot is used after all');
  yield v.frame(
    15,
    `Return ${list(result)}. This is the one case where a new array is unavoidable, and carrying from the right allocates it too.`,
  );
  return result;
};

export default trace;
