import type { TraceFn } from '@viz';

const short = (text: string) => (text.length <= 24 ? text : `${text.slice(0, 10)}…${text.slice(-10)} (${text.length} digits)`);
const list = (values: number[]) =>
  values.length <= 12 ? `[${values.join(', ')}]` : `[${values.slice(0, 4).join(', ')}, …, ${values.slice(-4).join(', ')}] (${values.length} digits)`;

const trace: TraceFn<{ digits: number[] }> = function* ({ digits }, v) {
  const n = digits.length;
  const arr = v.array('digits', digits);
  const text = v.array('text  (StringBuilder)', [], { style: 'chars' });
  const vars = v.vars();
  let handled = 0;
  vars.set('digit steps', 0);
  yield v.frame(
    3,
    `Turn the digits into a real number, add 1 and turn it back. A long can't hold this: it tops out at 19 digits (about 9.2·10¹⁸), and digits can be 100 long. So glue the digits into a string for BigInteger.`,
  );

  let built = '';
  for (let i = 0; i < n; i++) {
    built += String(digits[i]);
    handled++;
    arr.pointer('digit', i).mark(i, 'active').keep(i, 'done');
    text.push(String(digits[i])).mark(i, 'active');
    vars.set('digit steps', handled).mark('digit steps', 'active');
    yield v.frame(5, `Append ${digits[i]}: text is now "${short(built)}"`);
  }
  arr.pointer('digit', null);

  handled += n;
  vars.set('value', short(built)).set('digit steps', handled).mark('value', 'active');
  yield v.frame(
    7,
    `Parse "${short(built)}" into a BigInteger. Java reads it 9 digits at a time and multiplies the whole number built so far by 10⁹ each time, so all ${n} digit${n === 1 ? '' : 's'} are converted, which costs O(n²) for long inputs.`,
  );

  let trailingNines = 0;
  while (trailingNines < n && digits[n - 1 - trailingNines] === 9) trailingNines++;
  const changed = trailingNines + 1;
  const sum = (BigInt(built) + 1n).toString();
  handled += sum.length;
  vars.set('sum', short(sum)).set('digit steps', handled).mark('sum', 'active');
  yield v.frame(
    8,
    `value + 1 = ${short(sum)}. Then toString() converts every digit back to decimal, another O(n²)${
      changed > n
        ? '. Here every digit did change, because all of them were 9.'
        : changed === n
          ? '. Here every digit did change, because the carry ran all the way to the front.'
          : `, although adding 1 changed only ${changed} digit${changed === 1 ? '' : 's'}.`
    }`,
  );

  const result = new Array<number | null>(sum.length).fill(null);
  const out = v.array('result', result);
  yield v.frame(
    9,
    sum.length > n
      ? `sum has ${sum.length} digits, one more than the input, because the + 1 carried all the way to the front`
      : `sum has ${sum.length} digit${sum.length === 1 ? '' : 's'}, so allocate a new array of that length`,
  );

  for (let i = 0; i < sum.length; i++) {
    const digit = sum.charCodeAt(i) - 48;
    result[i] = digit;
    handled++;
    out.set(i, digit).mark(i, 'active');
    vars.set('digit steps', handled).mark('digit steps', 'active');
    yield v.frame(11, `result[${i}] = '${sum[i]}' − '0' = ${digit}`);
  }

  out.keep(
    Array.from({ length: sum.length }, (_, i) => i),
    'found',
  );
  vars.mark('digit steps', 'bad');
  yield v.frame(
    13,
    `Return ${list(result as number[])} after ${handled} digit steps, with a builder, two strings and two BigIntegers made along the way. ${
      changed >= n
        ? 'Carrying from the right also visits every digit here, but with no strings or BigIntegers.'
        : `Carrying from the right looks at only ${changed} digit${changed === 1 ? '' : 's'} here and changes the array in place.`
    }`,
  );
  return result;
};

export default trace;
