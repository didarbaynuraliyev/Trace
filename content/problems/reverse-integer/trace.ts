import type { TraceFn } from '@viz';

const MAX = 2147483647;
const MIN = -2147483648;
const MAX_TENTH = 214748364;
const MIN_TENTH = -214748364;
const term = (d: number) => (d < 0 ? `(${d})` : String(d));

const trace: TraceFn<{ x: number }> = function* ({ x }, v) {
  const original = String(x).split('');
  const digits = v.array('x (original digits)', original, { style: 'chars' });
  const built = v.array('result', ['0'], { style: 'chars' });
  const vars = v.vars();
  let result = 0;
  vars.set('x', x).set('result', result);
  if (x < 0) digits.keep(0, 'muted');
  yield v.frame(
    3,
    `result starts at 0. Plan: pop the last digit off x and push it onto the end of result until x has no digits left.${x < 0 ? ' The sign takes care of itself: every digit of a negative x comes out negative.' : ''}`,
  );

  let next = original.length - 1;
  let round = 0;
  let signExplained = false;
  while (x !== 0) {
    round++;
    const digit = (x % 10) | 0;
    digits.pointer('digit', next).mark(next, 'active');
    vars.set('digit', digit).mark('digit', 'active');
    const explainSign = digit < 0 && !signExplained;
    if (explainSign) signExplained = true;
    yield v.frame(
      5,
      `digit = x % 10 = ${digit}, the last digit of x.${explainSign ? ' Java’s % keeps the sign of x, so the digit is negative.' : ''}`,
    );

    x = (x / 10) | 0;
    digits.keep(next, 'done');
    next--;
    vars.set('x', x).mark('x', 'active');
    yield v.frame(6, `x = x / 10 = ${x}. Integer division drops the digit we just took${round === 1 ? ' (it rounds toward zero, also for negatives)' : ''}.`);

    if (result >= 0) {
      vars.set('MAX / 10', MAX_TENTH);
      if (result > MAX_TENTH || (result === MAX_TENTH && digit > 7)) {
        vars.mark('result', 'bad').mark('MAX / 10', 'bad');
        built.keep(Array.from({ length: built.length }, (_, i) => i), 'bad');
        yield v.frame(
          7,
          result > MAX_TENTH
            ? `Guard: result = ${result} > ${MAX_TENTH}, so result · 10 alone would pass ${MAX}. The reversed number cannot fit in an int.`
            : `Guard: result is exactly ${MAX_TENTH}, so result · 10 = 2147483640 and a last digit of ${digit} > 7 would pass ${MAX}.`,
          'aha',
        );
        yield v.frame(8, 'Return 0 before the multiplication ever happens, so no overflow takes place.');
        return 0;
      }
      vars.mark('MAX / 10', 'compare');
      yield v.frame(
        7,
        result === MAX_TENTH
          ? `Guard: result is exactly ${MAX_TENTH}, so only a digit up to 7 still fits. ${digit} ≤ 7, so it is safe.`
          : `Guard before multiplying: result = ${result} < ${MAX_TENTH} = MAX / 10, so result · 10 + ${term(digit)} cannot pass ${MAX}.`,
      );
    } else {
      vars.set('MIN / 10', MIN_TENTH);
      if (result < MIN_TENTH || (result === MIN_TENTH && digit < -8)) {
        vars.mark('result', 'bad').mark('MIN / 10', 'bad');
        built.keep(Array.from({ length: built.length }, (_, i) => i), 'bad');
        yield v.frame(
          10,
          result < MIN_TENTH
            ? `Guard: result = ${result} < ${MIN_TENTH}, so result · 10 alone would fall below ${MIN}. The reversed number cannot fit in an int.`
            : `Guard: result is exactly ${MIN_TENTH}, so result · 10 = -2147483640 and a last digit of ${digit} < -8 would fall below ${MIN}.`,
          'aha',
        );
        yield v.frame(11, 'Return 0 before the multiplication ever happens, so no overflow takes place.');
        return 0;
      }
      vars.mark('MIN / 10', 'compare');
      yield v.frame(
        10,
        result === MIN_TENTH
          ? `Guard: result is exactly ${MIN_TENTH}, so only a digit down to -8 still fits. ${digit} ≥ -8, so it is safe.`
          : `result is negative, so the upper check passed trivially. Lower guard: result = ${result} > ${MIN_TENTH} = MIN / 10, so result · 10 + ${term(digit)} cannot fall below ${MIN}.`,
      );
    }

    const previous = result;
    result = result * 10 + digit;
    built.setAll(String(result).split('')).mark(built.length - 1, 'found');
    vars.set('result', result).mark('result', 'found');
    const label = round === 2 || (round === 1 && x === 0) ? 'insight' : undefined;
    yield v.frame(
      13,
      result === 0
        ? `result = 0 · 10 + 0 = 0. A 0 popped from the end of x would be a leading zero of the answer, and leading zeros simply vanish.`
        : `result = ${previous} · 10 + ${term(digit)} = ${result}. Multiplying by 10 shifts the digits one place left and leaves a 0 at the end for the new digit.`,
      label,
    );
  }

  digits.pointer('digit', null);
  vars.mark('x', 'done');
  yield v.frame(4, 'x is 0, so every digit has been moved.');
  yield v.frame(15, `result = ${result} holds the digits in reverse order and fits in an int.`);
  return result;
};

export default trace;
