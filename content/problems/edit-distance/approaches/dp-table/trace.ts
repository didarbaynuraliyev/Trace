import type { TraceFn } from '@viz';

const LIMIT = 1500;
const SNAPSHOT_CELLS = 2_000_000;

function script(dist: number[][], word1: string, word2: string): { cells: [number, number][]; edits: string[] } {
  const cells: [number, number][] = [];
  const edits: string[] = [];
  let i = word1.length;
  let j = word2.length;
  cells.push([i, j]);
  while (i > 0 || j > 0) {
    if (i > 0 && j > 0 && word1[i - 1] === word2[j - 1]) {
      i--;
      j--;
    } else if (i > 0 && dist[i][j] === dist[i - 1][j] + 1) {
      edits.push(`delete '${word1[i - 1]}'`);
      i--;
    } else if (j > 0 && dist[i][j] === dist[i][j - 1] + 1) {
      edits.push(`insert '${word2[j - 1]}'`);
      j--;
    } else {
      edits.push(`replace '${word1[i - 1]}' with '${word2[j - 1]}'`);
      i--;
      j--;
    }
    cells.push([i, j]);
  }
  return { cells, edits: edits.reverse() };
}

const trace: TraceFn<{ word1: string; word2: string }> = function* ({ word1, word2 }, v) {
  const m = word1.length;
  const n = word2.length;
  const a = v.array('word1', word1.split(''), { style: 'chars' });
  const b = v.array('word2', word2.split(''), { style: 'chars' });
  const dist: number[][] = Array.from({ length: m + 1 }, () => new Array<number>(n + 1).fill(0));
  const grid = v.grid(
    'dist[i][j]  (first i letters of word1 → first j letters of word2)',
    Array.from({ length: m + 1 }, () => new Array<string | number>(n + 1).fill('')),
    { rowLabels: ['∅', ...word1.split('')], colLabels: ['∅', ...word2.split('')] },
  );
  const limit = Math.min(LIMIT, Math.floor(SNAPSHOT_CELLS / ((m + 1) * (n + 1))));
  let frames = 0;
  const frame = (line: number, note: string, label?: string) => {
    frames++;
    return v.frame(line, note, label);
  };

  yield frame(5, 'dist[i][j] will be the fewest edits that turn the first i letters of word1 into the first j letters of word2.');
  for (let i = 0; i <= m; i++) {
    dist[i][0] = i;
    grid.set(i, 0, i).mark(i, 0, 'active');
  }
  yield frame(7, 'Column ∅: turning i letters into the empty string takes exactly i deletions.');
  for (let j = 0; j <= n; j++) {
    dist[0][j] = j;
    grid.set(0, j, j).mark(0, j, 'active');
  }
  yield frame(10, 'Row ∅: building j letters out of nothing takes exactly j insertions.');

  let labelled = false;
  for (let i = 1; i <= m; i++) {
    for (let j = 1; j <= n; j++) {
      const x = word1[i - 1];
      const y = word2[j - 1];
      const show = frames < limit;
      if (x === y) {
        dist[i][j] = dist[i - 1][j - 1];
        grid.set(i, j, dist[i][j]);
        if (!show) continue;
        grid.mark(i, j, 'active').mark(i - 1, j - 1, 'compare');
        a.pointer('i-1', i - 1).mark(i - 1, 'found');
        b.pointer('j-1', j - 1).mark(j - 1, 'found');
        yield frame(
          15,
          `Both prefixes end in '${x}', so keep that letter for free and solve the rest: dist[${i}][${j}] = dist[${i - 1}][${j - 1}] = ${dist[i][j]}.`,
        );
        continue;
      }
      const replace = dist[i - 1][j - 1];
      const remove = dist[i - 1][j];
      const insert = dist[i][j - 1];
      dist[i][j] = 1 + Math.min(replace, Math.min(remove, insert));
      grid.set(i, j, dist[i][j]);
      if (!show) continue;
      grid.mark(i, j, 'active').mark(i - 1, j - 1, 'compare').mark(i - 1, j, 'compare').mark(i, j - 1, 'compare');
      a.pointer('i-1', i - 1).mark(i - 1, 'active');
      b.pointer('j-1', j - 1).mark(j - 1, 'active');
      const insight: boolean = !labelled && i >= 2 && j >= 2;
      labelled ||= insight;
      const best = replace <= remove && replace <= insert ? 'replace' : remove <= insert ? 'delete' : 'insert';
      yield frame(
        20,
        `'${x}' ≠ '${y}', so one edit must fix the end. Replace '${x}' with '${y}': 1 + dist[${i - 1}][${j - 1}] = ${1 + replace}. Delete '${x}': 1 + dist[${i - 1}][${j}] = ${1 + remove}. Insert '${y}': 1 + dist[${i}][${j - 1}] = ${1 + insert}. Cheapest is ${best}: ${dist[i][j]}.`,
        insight ? 'insight' : undefined,
      );
    }
  }

  a.pointer('i-1', null);
  b.pointer('j-1', null);
  const { cells, edits } = script(dist, word1, word2);
  for (const [i, j] of cells) grid.keep(i, j, 'found');
  const skipped = frames >= limit ? 'The animation skipped the later cells. ' : '';
  const how = edits.length === 0
    ? 'The words are already equal.'
    : edits.length <= 5
      ? `Walking back through the table gives one cheapest plan: ${edits.join(', ')}.`
      : 'The highlighted cells trace one cheapest plan back to the top-left corner.';
  yield v.frame(24, `${skipped}dist[${m}][${n}] = ${dist[m][n]}. ${how}`);
  return dist[m][n];
};

export default trace;
