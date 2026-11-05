import type { TraceFn } from '@viz';

const bin8 = (x: number) => (x & 0xff).toString(2).padStart(8, '0');
const bitsOf = (x: number) => Array.from({ length: 32 }, (_, k) => (x >>> (31 - k)) & 1);
const col = (bit: number) => 31 - bit;
const SHOWN = 6;

const trace: TraceFn<{ n: number }> = function* ({ n }, v) {
  const input = n | 0;
  const grid = v.grid(
    '32-bit patterns (columns are bit positions)',
    [bitsOf(input), Array.from({ length: 32 }, () => '')],
    { rowLabels: ['n', 'result'], colLabels: Array.from({ length: 32 }, (_, k) => String(31 - k)) },
  );
  const table = v.map('REVERSED  (byte → byte reversed)');
  const vars = v.vars();
  vars.set('table steps', 0).set('lookups', 0);
  yield v.frame(
    2,
    'Before the first call, when the class loads, REVERSED gets 256 slots: one for every possible byte value.',
  );

  const REVERSED = new Array<number>(256).fill(0);
  for (let b = 0; b < 256; b++) {
    REVERSED[b] = (REVERSED[b >> 1] >> 1) | ((b & 1) << 7);
    if (b >= SHOWN) continue;
    table.set(bin8(b), bin8(REVERSED[b])).mark(bin8(b), 'active');
    if (b > 0) table.mark(bin8(b >> 1), 'compare');
    vars.set('table steps', b + 1).mark('table steps', 'active');
    const note =
      b === 0
        ? 'REVERSED[0] = 0: eight zeros reversed are still eight zeros.'
        : b === 1
          ? `b = 00000001: b >> 1 = 0 drops b's lowest bit, and REVERSED[0] is already known. Shift it right one place to make room at the top, then (b & 1) << 7 puts the dropped bit there: ${bin8(REVERSED[b])}.`
          : `b = ${bin8(b)}: REVERSED[${b >> 1}] >> 1 = ${bin8(REVERSED[b >> 1] >> 1)}, plus b's lowest bit (${b & 1}) at bit 7: ${bin8(REVERSED[b])}.`;
    yield v.frame(6, note);
  }

  vars.set('table steps', 256).mark('table steps', 'active');
  yield v.frame(
    5,
    `…and so on up to b = 255. Each entry reuses the one for b >> 1, which is always smaller, so 256 steps fill the table. They run once, not on every call.`,
  );

  table.clear();
  const parts = [
    { line: 11, byte: input & 0xff, shift: 24, from: 0 },
    { line: 12, byte: (input >>> 8) & 0xff, shift: 16, from: 8 },
    { line: 13, byte: (input >>> 16) & 0xff, shift: 8, from: 16 },
    { line: 14, byte: input >>> 24, shift: 0, from: 24 },
  ];
  let result = 0;
  for (let k = 0; k < parts.length; k++) {
    const { line, byte, shift, from } = parts[k];
    const rev = REVERSED[byte];
    result |= rev << shift;
    for (let bit = 0; bit < 8; bit++) {
      grid.mark(0, col(from + bit), 'active');
      grid.set(1, col(shift + bit), (rev >> bit) & 1).mark(1, col(shift + bit), 'found');
    }
    table.set(bin8(byte), bin8(rev)).mark(bin8(byte), 'active');
    vars.set('lookups', k + 1).mark('lookups', 'active');
    const note =
      k === 0
        ? `Byte 0 of n (bits 7…0) is ${bin8(byte)}. REVERSED[${byte}] = ${bin8(rev)}, and << 24 moves it to bits 31…24: the lowest byte becomes the highest, already reversed inside.`
        : k === 1
          ? `Byte 1 (bits 15…8) is ${bin8(byte)}. REVERSED gives ${bin8(rev)}, and << 16 puts it in bits 23…16.`
          : k === 2
            ? `Byte 2 (bits 23…16) is ${bin8(byte)}. REVERSED gives ${bin8(rev)}, and << 8 puts it in bits 15…8.`
            : `Byte 3 (bits 31…24) is ${bin8(byte)}. n >>> 24 needs no mask because >>> fills with zeros. REVERSED gives ${bin8(rev)}, which stays in bits 7…0.`;
    yield v.frame(line, note);
  }

  vars.set('result', result).mark('result', 'found');
  yield v.frame(
    11,
    `result = ${result}${result < 0 ? ' (bit 31 is 1, so Java prints it negative)' : ''}. Each call costs 4 lookups and 3 ORs instead of 32 rounds, paid for by a 256-entry table that had to be built first.`,
  );
  return result;
};

export default trace;
