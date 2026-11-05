import type { TraceFn } from '@viz';

const trace: TraceFn<{ n: number }> = function* ({ n }, v) {
  const input = n | 0;
  const bits = (input >>> 0).toString(2).split('');
  const bitsView = v.array('bits  (Integer.toBinaryString)', bits, { style: 'chars' });
  const paddedView = v.array('padded', [], { style: 'chars' });
  const reversedView = v.array('reversed  (StringBuilder)', [], { style: 'chars' });
  const vars = v.vars();
  vars.set('n', input).set('swaps', 0).set('digits parsed', 0);

  const missing = 32 - bits.length;
  bitsView.mark(
    Array.from({ length: bits.length }, (_, i) => i),
    'active',
  );
  yield v.frame(
    3,
    missing === 0
      ? `${input} is negative, so bit 31 is 1 and toBinaryString returns all 32 characters: it reads the pattern as unsigned.`
      : `Integer.toBinaryString(${input}) = "${bits.join('')}": only ${bits.length} character${bits.length === 1 ? '' : 's'}, because it leaves out the ${missing} leading zeros.`,
  );

  const padded = [...Array.from({ length: missing }, () => '0'), ...bits];
  paddedView.setAll(padded);
  if (missing > 0) {
    paddedView.mark(
      Array.from({ length: missing }, (_, i) => i),
      'active',
    );
  }
  const shortReversed = [...bits].reverse().join('');
  yield v.frame(
    4,
    missing === 0
      ? '"0".repeat(0) adds nothing, but the concatenation still copies all 32 characters into a new string.'
      : `Pad with ${missing} zeros to exactly 32 characters. Without them, reversing "${bits.join('')}" would give "${shortReversed}" = ${parseInt(shortReversed, 2)}, and bit 0 would never reach bit 31.`,
  );

  const buffer = [...padded];
  reversedView.setAll(buffer);
  yield v.frame(
    5,
    'new StringBuilder(padded) copies the 32 characters into a buffer. reverse() then swaps mirrored pairs, starting in the middle.',
  );

  let swaps = 0;
  let explainedSame = false;
  for (let j = 15; j >= 0; j--) {
    const k = 31 - j;
    const left = buffer[j];
    const right = buffer[k];
    buffer[j] = right;
    buffer[k] = left;
    swaps++;
    reversedView.set(j, right).set(k, left).mark([j, k], 'active');
    vars.set('swaps', swaps).mark('swaps', 'active');
    const note =
      swaps === 1
        ? `Swap positions 15 and 16, the middle pair: '${left}' ↔ '${right}'.`
        : swaps === 16
          ? `16th swap: positions 0 and 31. Character 31, which held bit 0, is now first, where bit 31 belongs.`
          : left === right && !explainedSame
            ? `Swap ${j} ↔ ${k}: both are '${left}', so nothing visibly changes, but it is still a step.`
            : `Swap ${j} ↔ ${k}: '${left}' ↔ '${right}'.`;
    if (left === right && swaps > 1) explainedSame = true;
    yield v.frame(5, note);
  }

  reversedView.keep(
    Array.from({ length: 32 }, (_, i) => i),
    'done',
  );
  yield v.frame(5, `toString() copies the buffer into a third 32-character string: reversed = "${buffer.join('')}".`);

  const unsigned = parseInt(buffer.join(''), 2);
  const result = unsigned | 0;
  vars.set('digits parsed', 32).mark('digits parsed', 'active').set('result', result).mark('result', 'found');
  reversedView.keep(
    Array.from({ length: 32 }, (_, i) => i),
    'found',
  );
  yield v.frame(
    6,
    buffer[0] === '1'
      ? `parseUnsignedInt reads 32 digits: the unsigned value ${unsigned}, whose 32 bits Java prints as ${result}. Integer.parseInt(reversed, 2) would throw here, because ${unsigned} is above 2³¹ − 1.`
      : `parseUnsignedInt reads 32 digits: ${result}. Integer.parseInt would also work for this input, but only because input bit 0 is 0; it throws whenever the reversed string starts with 1.`,
  );

  yield v.frame(
    6,
    `Return ${result}, the same pattern 32 shift rounds give. This way it took several temporary strings, ${swaps} swaps and 32 parsed digits; the shift loop works on two ints and allocates nothing.`,
  );
  return result;
};

export default trace;
