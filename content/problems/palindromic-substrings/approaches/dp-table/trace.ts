import type { TraceFn } from '@viz';

const FRAME_BUDGET = 1500;
const GRID_LIMIT = 12;
const quote = (text: string) => `"${text}"`;

const trace: TraceFn<{ s: string }> = function* ({ s }, v) {
  const n = s.length;
  const chars = v.array('s', s.split(''), { style: 'chars' });
  const headers = s.split('').map((ch, i) => `${i} ${ch}`);
  const table =
    n <= GRID_LIMIT
      ? v.grid(
          'pal[i][j]: is s[i..j] a palindrome?  (row i = start, column j = end)',
          Array.from({ length: n }, () => Array.from({ length: n }, () => '')),
          { rowLabels: headers, colLabels: headers },
        )
      : null;
  if (table) for (let i = 0; i < n; i++) for (let j = 0; j < i; j++) table.keep(i, j, 'muted');
  const vars = v.vars();
  const pal = Array.from({ length: n }, () => new Uint8Array(n));
  let budget = FRAME_BUDGET;
  const live = () => budget-- > 0;
  let count = 0;
  vars.set('table cells', n * n).set('count', 0).mark('table cells', 'bad');
  yield v.frame(
    4,
    `pal[i][j] will say whether s[i..j] is a palindrome: a ${n} × ${n} table of ${n * n} booleans, of which only the ${(n * (n + 1)) / 2} with i ≤ j are used. Every ✓ is one palindrome to count.`,
  );
  yield v.frame(
    6,
    's[i..j] is a palindrome when its two ends match and its inside, pal[i + 1][j − 1], is one. That cell sits one row below, so fill the rows from the bottom up.',
  );

  for (let i = n - 1; i >= 0; i--) {
    for (let j = i; j < n; j++) {
      const ends = s[i] === s[j];
      const short = j - i < 2;
      const inside = !short && pal[i + 1][j - 1] === 1;
      const yes = ends && (short || inside);
      if (yes) {
        pal[i][j] = 1;
        count++;
      }
      vars.set('count', count);
      if (table) {
        table.set(i, j, yes ? '✓' : '✗');
        if (yes) table.keep(i, j, 'found');
      }

      if (!live()) continue;
      chars.pointer('i', i).pointer('j', j).range(i, j).mark(i, ends ? 'active' : 'bad').mark(j, ends ? 'active' : 'bad');
      if (table) {
        table.mark(i, j, 'active');
        if (ends && !short) table.mark(i + 1, j - 1, 'compare');
      }
      if (yes) vars.mark('count', 'found');
      const cell = `pal[${i}][${j}]`;
      const piece = quote(s.slice(i, j + 1));
      const inner = quote(s.slice(i + 1, j));
      let note: string;
      if (i === j) {
        note = `${cell}: the single letter '${s[i]}' is a palindrome. ✓ (count = ${count})`;
      } else if (!ends) {
        note = `${cell}: s[${i}] = '${s[i]}' ≠ s[${j}] = '${s[j]}', so ${piece} is not a palindrome. ✗${short ? '' : ' No need to look inside.'}`;
      } else if (short) {
        note = `${cell}: '${s[i]}' = '${s[j]}' with nothing between them, so ${piece} is a palindrome. ✓ (count = ${count})`;
      } else if (inside) {
        note = `${cell}: the ends match ('${s[i]}'), and pal[${i + 1}][${j - 1}] = ✓ says ${inner} is a palindrome, so ${piece} is one too: one lookup, no re-checking. ✓ (count = ${count})`;
      } else {
        note = `${cell}: the ends match ('${s[i]}'), but pal[${i + 1}][${j - 1}] = ✗ says ${inner} isn't a palindrome, so ${piece} isn't either. ✗`;
      }
      yield v.frame(yes ? 10 : 8, note);
    }
  }

  chars.pointer('i', null).pointer('j', null).range(null);
  vars.mark('count', 'found').mark('table cells', 'bad');
  const skipped = budget < 0 ? 'The animation skipped the later cells, which follow the same pattern. ' : '';
  yield v.frame(
    14,
    `${skipped}Every cell with i ≤ j is filled, each with one comparison and at most one lookup: count = ${count}, one per ✓. But the table holds ${n * n} booleans; at n = 10⁴ that's 10⁸, about 100 MB, where expanding around centers needs none.`,
  );
  return count;
};

export default trace;
