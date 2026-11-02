import type { TraceFn } from '@viz';

const SUPERSCRIPT = '⁰¹²³⁴⁵⁶⁷⁸⁹';
const sup = (k: number) => String(k).split('').map((d) => SUPERSCRIPT[Number(d)]).join('');
const fmt = (value: number) => (Number.isInteger(value) && Math.abs(value) < 1e15 ? String(value) : String(Number(value.toPrecision(10))));
const factor = (value: number) => (value < 0 ? `(${fmt(value)})` : fmt(value));

const trace: TraceFn<{ x: number; n: number }> = function* ({ x, n }, v) {
  let exponent = n;
  const magnitude = Math.abs(n);
  const powers = magnitude <= 40 ? v.array('result after each multiplication', Array.from({ length: magnitude }, () => null)) : null;
  const vars = v.vars();
  vars.set('x', fmt(x)).set('n', n).set('exponent', exponent);
  yield v.frame(
    3,
    n < 0
      ? `n = ${n} is negative. Copy it into a long first, because flipping the sign of -2³¹ does not fit in an int.`
      : `Copy n = ${n} into a long exponent. The plan: multiply by x once for every unit of the exponent.`,
  );

  if (exponent < 0) {
    x = 1 / x;
    exponent = -exponent;
    vars.set('x', fmt(x)).set('exponent', exponent).mark('x', 'active').mark('exponent', 'active');
    yield v.frame(6, `x^${n} = (1/x)^${-n}, so replace x by 1/x = ${fmt(x)} and make the exponent positive: ${exponent}`);
  }

  let result = 1;
  let multiplications = 0;
  const history: number[] = [];
  vars.set('result', 1).set('multiplications', 0);
  yield v.frame(
    8,
    exponent === 0
      ? 'The exponent is 0, so the loop never runs and the answer is the empty product 1'
      : `result starts at the empty product 1. The loop will run ${exponent} times, once per factor of x.`,
  );

  for (let i = 0; i < exponent; i++) {
    const before = result;
    result *= x;
    multiplications++;
    history.push(result);
    powers?.set(i, fmt(result)).mark(i, 'active');
    if (i > 0) powers?.keep(i - 1, 'done');
    vars.set('i', i).set('result', fmt(result)).set('multiplications', multiplications).mark('result', 'active').mark('multiplications', 'active');
    let note = `result = ${factor(before)} · ${factor(x)} = ${fmt(result)} = x${sup(i + 1)}`;
    if (i === 3 && exponent > 4) {
      powers?.mark(1, 'compare');
      note = `${note}. Squaring x² = ${fmt(history[1])} would have reached x⁴ in one step instead of two, but this loop never reuses a result.`;
    } else if (i === 0) {
      note = `${note}. One multiplication per step, so the exponent grows by just 1 each time.`;
    }
    yield v.frame(10, note, i === 3 && exponent > 4 ? 'insight' : undefined);
  }

  if (magnitude > 0) powers?.keep(magnitude - 1, 'found');
  vars.mark('result', 'found').mark('multiplications', 'active');
  yield v.frame(
    12,
    `x^${n} = ${fmt(result)} after ${multiplications} multiplication${multiplications === 1 ? '' : 's'}, one per unit of |n|. For n = 2³¹ − 1 that is over 2·10⁹ multiplications.`,
  );
  return result;
};

export default trace;
