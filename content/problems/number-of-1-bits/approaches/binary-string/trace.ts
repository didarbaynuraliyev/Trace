import type { TraceFn } from '@viz';

const plural = (k: number, word: string) => `${k} ${word}${k === 1 ? '' : 's'}`;

const trace: TraceFn<{ n: number }> = function* ({ n }, v) {
  const binary = (n >>> 0).toString(2);
  const length = binary.length;
  const vars = v.vars();
  const chars = v.array('binary  (a new String)', binary.split(''), { style: 'chars' });
  vars.set('n', n).set('binary.length()', length).mark('binary.length()', 'active');
  yield v.frame(
    3,
    `Integer.toBinaryString(${n}) allocates a String of ${plural(length, 'character')}, one '0' or '1' per binary digit, with the leading zeros left out. Building it already takes one step per digit.`,
  );

  let count = 0;
  let zeros = 0;
  vars.set('count', count);
  yield v.frame(4, `count = 0. Now walk the String from the highest digit to the lowest, counting the '1' characters.`);

  for (let i = 0; i < length; i++) {
    const bit = length - 1 - i;
    chars.pointer('i', i);
    vars.set('i', i);
    if (binary[i] === '1') {
      count++;
      chars.keep(i, 'found').mark(i, 'active');
      vars.set('count', count).mark('count', 'active');
      yield v.frame(7, `charAt(${i}) is '1' (bit ${bit}), so count = ${count}.`);
    } else {
      zeros++;
      chars.keep(i, 'bad').mark(i, 'active');
      vars.set("'0's visited", zeros).mark("'0's visited", 'bad');
      yield v.frame(6, `charAt(${i}) is '0' (bit ${bit}). Nothing to count, but the loop still has to look at it.`);
    }
  }

  chars.pointer('i', null);
  vars.mark('count', 'found');
  yield v.frame(
    10,
    `Return ${count}. The loop visited all ${plural(length, 'digit')} a second time, ${zeros} of them '0's. The n & (n − 1) loop runs ${plural(count, 'time')} for this input and needs no String at all.`,
  );
  return count;
};

export default trace;
