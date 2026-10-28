import type { TraceFn } from '@viz';

const SUPERSCRIPT = '⁰¹²³⁴⁵⁶⁷⁸⁹';
const power = (k: number) => `2${String(k).split('').map((d) => SUPERSCRIPT[Number(d)]).join('')}`;
const xp = (k: number) => (k <= 20 ? `x^${2 ** k}` : `x^(2^${k})`);
const fmt = (value: number) => (Number.isInteger(value) && Math.abs(value) < 1e15 ? String(value) : String(Number(value.toPrecision(10))));
const factor = (value: number) => (value < 0 ? `(${fmt(value)})` : fmt(value));

const trace: TraceFn<{ x: number; n: number }> = function* ({ x, n }, v) {
  let exponent = n;
  const magnitude = Math.abs(n);
  const bits = magnitude.toString(2).split('').reverse();
  const columns = bits.map((_, k) => power(k));
  const table = v.grid('exponent in binary, lowest bit first', [bits, bits.map(() => null), bits.map(() => null)], {
    rowLabels: ['bit', 'base = x^(2^k)', 'result'],
    colLabels: columns,
  });
  const vars = v.vars();
  vars.set('x', fmt(x)).set('n', n).set('exponent', exponent);
  yield v.frame(
    3,
    n < 0
      ? `n = ${n} is negative. The exponent is copied into a long, because flipping the sign of -2³¹ does not fit in an int.`
      : `Copy n = ${n} into a long exponent. Its binary digits, lowest first, are shown in the table.`,
  );

  if (exponent < 0) {
    const flipped = 1 / x;
    x = flipped;
    exponent = -exponent;
    vars.set('x', fmt(x)).set('exponent', exponent).mark('x', 'active').mark('exponent', 'active');
    yield v.frame(6, `x^${n} = (1/x)^${-n}, so replace x by 1/x = ${fmt(x)} and make the exponent positive: ${exponent}`);
  }

  let result = 1;
  let base = x;
  table.set(1, 0, fmt(base)).mark(1, 0, 'active');
  vars.set('base', fmt(base)).set('result', 1);
  const ones = bits.map((b, k) => (b === '1' ? k : -1)).filter((k) => k >= 0);
  yield v.frame(
    9,
    magnitude === 0
      ? 'The exponent is 0, so the answer is the empty product: 1'
      : `${magnitude} = ${ones.length <= 6 ? ones.map((k) => 2 ** k).join(' + ') : `a sum of ${ones.length} powers of two`}, one for each 1-bit, so x^${magnitude} = ${ones.length <= 6 ? ones.map(xp).join(' · ') : 'the product of those x^(2^k)'}. base starts at x^1 = x; result starts at 1.`,
  );

  let k = 0;
  let labelled = false;
  while (exponent > 0) {
    const bit = exponent % 2;
    table.pointer('k', 0, k).mark(0, k, 'active');
    vars.set('exponent', exponent);
    if (bit === 1) {
      const before = result;
      result *= base;
      table.set(2, k, fmt(result)).keep(0, k, 'found').keep(1, k, 'found').mark(2, k, 'found');
      vars.set('result', fmt(result)).mark('result', 'found');
      yield v.frame(12, `Bit ${k} is 1, so ${xp(k)} is a factor of the answer: result = ${factor(before)} · ${factor(base)} = ${fmt(result)}`);
    } else {
      table.keep(0, k, 'muted').keep(1, k, 'muted');
      yield v.frame(11, `Bit ${k} is 0, so ${xp(k)} is not a factor: result stays ${fmt(result)}`);
    }

    const old = base;
    base *= base;
    vars.set('base', fmt(base)).mark('base', 'active');
    const last = exponent < 2;
    if (!last) table.set(1, k + 1, fmt(base)).mark(1, k + 1, 'active');
    const insight: boolean = !labelled && !last;
    labelled ||= insight;
    yield v.frame(
      14,
      last
        ? `Square base anyway (${fmt(base)}). It is never used again, because no higher bits are left.`
        : insight
          ? `Square base: ${xp(k)} · ${xp(k)} = ${xp(k + 1)} = ${fmt(base)}. One multiplication doubles the power, so 31 squarings reach x^(2^31), enough for any int exponent.`
          : `Square base: ${factor(old)}² = ${fmt(base)} = ${xp(k + 1)}`,
      insight ? 'insight' : undefined,
    );

    exponent = Math.floor(exponent / 2);
    vars.set('exponent', exponent).mark('exponent', 'active');
    yield v.frame(
      15,
      exponent > 0 ? `Shift the exponent right by one bit: the next bit to look at is bit ${k + 1}` : 'Shifting leaves 0: every bit has been used',
    );
    k++;
  }

  table.pointer('k', null);
  vars.mark('result', 'found');
  yield v.frame(17, `x^${n} = ${fmt(result)}, found with ${k} squarings instead of ${magnitude} multiplications`);
  return result;
};

export default trace;
