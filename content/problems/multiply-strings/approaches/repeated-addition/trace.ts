import type { TraceFn } from '@viz';

const SHOWN = 4;
const SIMULATE_DIGITS = 2_000_000n;

const SUPERSCRIPT = '⁰¹²³⁴⁵⁶⁷⁸⁹';
const power = (k: number) => `10${String(k).split('').map((d) => SUPERSCRIPT[Number(d)]).join('')}`;
const short = (text: string) => (text.length <= 24 ? text : `${text.slice(0, 10)}…${text.slice(-10)} (${text.length} digits)`);

function add(a: string, b: string): string {
  const sum: number[] = [];
  let i = a.length - 1;
  let j = b.length - 1;
  let carry = 0;
  while (i >= 0 || j >= 0 || carry > 0) {
    let digit = carry;
    if (i >= 0) digit += a.charCodeAt(i--) - 48;
    if (j >= 0) digit += b.charCodeAt(j--) - 48;
    sum.push(digit % 10);
    carry = Math.floor(digit / 10);
  }
  return sum.reverse().join('');
}

function decrement(number: string): string {
  const digits = number.split('');
  let i = digits.length - 1;
  while (digits[i] === '0') {
    digits[i] = '9';
    i--;
  }
  digits[i] = String(Number(digits[i]) - 1);
  if (digits[0] === '0' && digits.length > 1) return digits.slice(1).join('');
  return digits.join('');
}

const trace: TraceFn<{ num1: string; num2: string }> = function* ({ num1, num2 }, v) {
  const m = num1.length;
  const n = num2.length;
  const top = v.array('num1  (added once per unit of num2)', num1.split(''), { style: 'chars' });
  v.array('num2', num2.split(''), { style: 'chars' });
  const vars = v.vars();
  const every = Array.from({ length: m }, (_, k) => k);

  let total = '0';
  let remaining = num2;
  let additions = 0n;
  vars.set('total', total);
  yield v.frame(
    3,
    `Multiplication as repeated addition: start with total = 0 and add num1 = ${short(num1)} once for every unit of num2.`,
  );

  vars.set('remaining', short(remaining)).set('additions', '0');
  yield v.frame(
    4,
    `remaining counts down from ${short(num2)}, the number of additions still to do. num2 has ${n} digit${n === 1 ? '' : 's'}, so this count can be as large as ${power(n)} − 1.`,
  );

  while (remaining !== '0' && additions < BigInt(SHOWN)) {
    const before = total;
    total = add(total, num1);
    additions++;
    top.mark(every, 'active');
    vars.set('total', short(total)).set('additions', additions.toString()).mark('total', 'active').mark('additions', 'active');
    yield v.frame(
      6,
      additions === 1n
        ? `total = ${short(before)} + ${short(num1)} = ${short(total)}. Each addition walks every digit of total, which keeps getting longer.`
        : `total = ${short(before)} + ${short(num1)} = ${short(total)}`,
    );

    const was = remaining;
    remaining = decrement(remaining);
    vars.set('remaining', short(remaining)).mark('remaining', 'active');
    yield v.frame(7, `remaining = ${short(was)} − 1 = ${short(remaining)}`);
  }

  if (remaining !== '0') {
    const left = BigInt(remaining);
    let note: string;
    if (left * BigInt(m + n + 1) <= SIMULATE_DIGITS) {
      while (remaining !== '0') {
        total = add(total, num1);
        remaining = decrement(remaining);
        additions++;
      }
      note = `The same two steps repeat ${left} more time${left === 1n ? '' : 's'}: add ${short(num1)} to total, take 1 off remaining. Their frames are skipped.`;
    } else {
      total = (BigInt(num1) * BigInt(num2)).toString();
      additions = BigInt(num2);
      remaining = '0';
      note = `The same two steps would repeat ${short(left.toString())} more times. That is far too many to run (the judge stops it), so the animation skips ahead to where the loop would end.`;
    }
    vars.set('total', short(total)).set('remaining', '0').set('additions', short(additions.toString())).mark('additions', 'bad');
    yield v.frame(6, note);
  }

  vars.mark('remaining', 'found');
  yield v.frame(
    5,
    additions === 0n ? 'remaining is already 0, so the loop never runs' : `remaining is 0, so the loop stops after ${short(additions.toString())} additions`,
  );

  vars.mark('total', 'found').mark('additions', 'bad');
  yield v.frame(
    9,
    `Return ${short(total)}. That took ${short(additions.toString())} addition${additions === 1n ? '' : 's'} of whole strings, where the digit array needs only ${m} × ${n} = ${m * n} digit product${m * n === 1 ? '' : 's'}.`,
  );
  return total;
};

export default trace;
