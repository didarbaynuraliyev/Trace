import type { TraceFn } from '@viz';

const FRAME_BUDGET = 1500;
const CELL_BUDGET = 5_000_000;

function quote(text: string, length: number): string {
  const prefix = text.slice(0, length);
  return prefix.length > 12 ? `"…${prefix.slice(-11)}"` : `"${prefix}"`;
}

const trace: TraceFn<{ s: string; t: string }> = function* ({ s, t }, v) {
  const m = s.length;
  const n = t.length;
  const sArr = v.array('s', s.split(''), { style: 'chars' });
  const tArr = v.array('t', t.split(''), { style: 'chars' });
  const ways: number[][] = Array.from({ length: m + 1 }, () => new Array<number>(n + 1).fill(0));
  const cells = Array.from({ length: m + 1 }, (_, i) => Array.from({ length: n + 1 }, (_, j) => (i === 0 && j > 0 ? 0 : '')));
  const grid = v.grid('ways[i][j]  (first i letters of s → first j letters of t)', cells, {
    rowLabels: ['∅', ...s.split('')],
    colLabels: ['∅', ...t.split('')],
  });
  const LIMIT = Math.max(2, Math.min(FRAME_BUDGET, Math.floor(CELL_BUDGET / ((m + 1) * (n + 1)))));
  let frames = 0;
  const frame = (line: number, note: string, label?: string) => {
    frames++;
    return v.frame(line, note, label);
  };

  yield frame(5, 'ways[i][j] counts the ways to spell the first j letters of t with the first i letters of s. With no letters of s, a non-empty t is impossible, so row ∅ is 0.');
  for (let i = 0; i <= m; i++) {
    ways[i][0] = 1;
    grid.set(i, 0, 1).mark(i, 0, 'active');
  }
  yield frame(7, 'The empty prefix of t is spelled exactly one way, by picking nothing, so column ∅ is all 1.');

  let labelled = false;
  for (let i = 1; i <= m; i++) {
    for (let j = 1; j <= n; j++) {
      const a = s[i - 1];
      const b = t[j - 1];
      const above = ways[i - 1][j];
      ways[i][j] = above;
      const diagonal = ways[i - 1][j - 1];
      if (frames >= LIMIT) {
        if (a === b) ways[i][j] = (above + diagonal) | 0;
        grid.set(i, j, ways[i][j]);
        continue;
      }
      grid.set(i, j, above).mark(i, j, 'active').mark(i - 1, j, 'compare');
      sArr.pointer('i-1', i - 1).mark(i - 1, a === b ? 'found' : 'active');
      tArr.pointer('j-1', j - 1).mark(j - 1, a === b ? 'found' : 'compare');
      if (a !== b) {
        yield frame(
          11,
          `'${a}' ≠ '${b}', so this '${a}' can't end ${quote(t, j)}: every way skips it, and ways[${i}][${j}] = ways[${i - 1}][${j}] = ${above}.`,
        );
        continue;
      }
      yield frame(
        11,
        `'${a}' = '${b}', so there are two choices. Skip this '${a}': then ${quote(s, i - 1)} must spell ${quote(t, j)} on its own, ways[${i - 1}][${j}] = ${above}.`,
      );
      ways[i][j] = (above + diagonal) | 0;
      grid.set(i, j, ways[i][j]).mark(i, j, 'active').mark(i - 1, j - 1, 'compare').mark(i - 1, j, 'compare');
      sArr.pointer('i-1', i - 1).mark(i - 1, 'found');
      tArr.pointer('j-1', j - 1).mark(j - 1, 'found');
      const insight: boolean = !labelled && above > 0 && diagonal > 0;
      labelled ||= insight;
      yield frame(
        13,
        `Or use this '${a}' as the last letter of ${quote(t, j)}: then ${quote(s, i - 1)} must spell ${quote(t, j - 1)}, ways[${i - 1}][${j - 1}] = ${diagonal}. Both count: ${above} + ${diagonal} = ${ways[i][j]}.`,
        insight ? 'insight' : undefined,
      );
    }
  }

  sArr.pointer('i-1', null);
  tArr.pointer('j-1', null);
  grid.keep(m, n, 'found');
  const skipped = frames >= LIMIT ? 'The animation skipped the later cells. ' : '';
  yield v.frame(
    17,
    `${skipped}ways[${m}][${n}] = ${ways[m][n]}: all of s spells all of t in ${ways[m][n]} ${ways[m][n] === 1 ? 'way' : 'ways'}.`,
  );
  return ways[m][n];
};

export default trace;
