import type { TraceFn } from '@viz';

const MAX = 2147483647;
const MIN = -2147483648;

const trace: TraceFn<{ x: number }> = function* ({ x }, v) {
  const digits = String(Math.abs(x)).split('');
  const digitsView = v.array('digits', digits, { style: 'chars' });
  const reversedView = v.array('reversed', [], { style: 'chars' });
  const vars = v.vars();
  vars.set('x', x);
  yield v.frame(
    3,
    x < 0
      ? `x is negative, so take Math.abs((long) x) first. The cast matters for −2147483648, whose absolute value doesn't fit in an int. digits = "${digits.join('')}".`
      : `digits = "${digits.join('')}": the ${digits.length} decimal digit${digits.length === 1 ? '' : 's'} of x as text.`,
  );

  const reversed = [...digits].reverse();
  reversedView.setAll(reversed);
  digitsView.keep(
    Array.from({ length: digits.length }, (_, i) => i),
    'done',
  );
  yield v.frame(
    4,
    `A StringBuilder reverses the ${digits.length} character${digits.length === 1 ? '' : 's'} and toString() copies them into a second string: "${reversed.join('')}".`,
  );

  let value = Number(reversed.join(''));
  vars.set('value  (64-bit long)', value).mark('value  (64-bit long)', value > MAX ? 'bad' : 'active');
  let leadingZeros = 0;
  while (leadingZeros < reversed.length - 1 && reversed[leadingZeros] === '0') leadingZeros++;
  yield v.frame(
    5,
    `Long.parseLong("${reversed.join('')}") = ${value}.${leadingZeros > 0 ? ` The leading zero${leadingZeros === 1 ? '' : 's'} simply disappear${leadingZeros === 1 ? 's' : ''} in the parse.` : ''}${value > MAX ? ` That is above 2³¹ − 1 = ${MAX}: it can only exist because value is a 64-bit long, and the problem says to assume nothing wider than 32 bits.` : ''}`,
  );

  if (x < 0) {
    value = -value;
    vars.set('value  (64-bit long)', value).mark('value  (64-bit long)', 'active');
    yield v.frame(7, `x was negative, so value = −value = ${value}.`);
  } else {
    yield v.frame(6, 'x is not negative, so value keeps its sign.');
  }

  if (value > MAX || value < MIN) {
    vars.mark('value  (64-bit long)', 'bad');
    reversedView.keep(
      Array.from({ length: reversed.length }, (_, i) => i),
      'bad',
    );
    yield v.frame(
      9,
      value > MAX
        ? `${value} > ${MAX}, so the reversed number doesn't fit in an int.`
        : `${value} < ${MIN}, so the reversed number doesn't fit in an int.`,
    );
    yield v.frame(
      10,
      'Return 0. The check was easy only because a long could hold the too-big value. With 32 bits only, the guard has to run before the overflow, digit by digit.',
    );
    return 0;
  }

  vars.mark('value  (64-bit long)', 'found');
  reversedView.keep(
    Array.from({ length: reversed.length }, (_, i) => i),
    'found',
  );
  yield v.frame(9, `${value} lies within [${MIN}, ${MAX}], so the cast to int is safe.`);
  yield v.frame(
    12,
    `Return ${value}. It took two strings and a 64-bit long; pop, push and guard gets there with three ints.`,
  );
  return value;
};

export default trace;
