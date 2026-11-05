import type { TraceFn } from '@viz';

const LIMIT = 1500;
const SNAPSHOT_CELLS = 2_000_000;

const tf = (b: boolean) => (b ? 'T' : 'F');

const trace: TraceFn<{ s: string; p: string }> = function* ({ s, p }, v) {
  const m = s.length;
  const n = p.length;
  const sArr = v.array('s', s.split(''), { style: 'chars' });
  const pArr = v.array('p', p.split(''), { style: 'chars' });
  const match: boolean[][] = Array.from({ length: m + 1 }, () => new Array<boolean>(n + 1).fill(false));
  const grid = v.grid(
    'match[i][j]  (first i letters of s vs first j characters of p)',
    Array.from({ length: m + 1 }, () => new Array<string>(n + 1).fill('')),
    { rowLabels: ['∅', ...s.split('')], colLabels: ['∅', ...p.split('')] },
  );
  const fits = (c: string, token: string) => token === '.' || token === c;
  const limit = Math.min(LIMIT, Math.floor(SNAPSHOT_CELLS / ((m + 1) * (n + 1))));
  let frames = 0;
  const frame = (line: number, note: string, label?: string) => {
    frames++;
    return v.frame(line, note, label);
  };

  yield frame(5, 'match[i][j] answers one question: do the first i letters of s match the first j characters of p? Fill it row by row.');
  match[0][0] = true;
  grid.set(0, 0, 'T').keep(0, 0, 'found').mark(0, 0, 'active');
  for (let i = 1; i <= m; i++) grid.set(i, 0, 'F');
  yield frame(6, 'An empty pattern matches only the empty string: match[0][0] = T, and the rest of column ∅ stays F.');

  let labelled = false;
  for (let i = 0; i <= m; i++) {
    for (let j = 1; j <= n; j++) {
      const letter = i > 0 ? s[i - 1] : '';
      const quiet = frames >= limit;
      if (!quiet) {
        grid.mark(i, j, 'active');
        pArr.pointer('j-1', j - 1);
        sArr.pointer('i-1', i > 0 ? i - 1 : null);
      }
      if (p[j - 1] === '*') {
        const token = p[j - 2];
        const piece = `"${token}*"`;
        const zero = match[i][j - 2];
        const fitsLetter = i > 0 && fits(letter, token);
        const more = fitsLetter && match[i - 1][j];
        match[i][j] = zero || more;
        grid.set(i, j, tf(match[i][j]));
        if (match[i][j]) grid.keep(i, j, 'found');
        if (quiet) continue;
        grid.mark(i, j - 2, 'compare');
        if (fitsLetter) grid.mark(i - 1, j, 'compare');
        pArr.mark(j - 2, 'active').mark(j - 1, 'active');
        if (i > 0) sArr.mark(i - 1, fitsLetter ? 'found' : 'bad');
        const zeroPart = `Zero copies: drop ${piece} and check match[${i}][${j - 2}] = ${tf(zero)}.`;
        const morePart = i === 0
          ? 'More copies: impossible, s has no letters here.'
          : !fitsLetter
            ? `More copies: '${letter}' doesn't fit '${token}', so ${piece} can't take it.`
            : `More copies: '${letter}' fits '${token}', so let ${piece} take it and look up: match[${i - 1}][${j}] = ${tf(match[i - 1][j])}.`;
        const insight: boolean = !labelled && more;
        labelled ||= insight;
        yield frame(12, `${piece} matches any number of '${token}'. ${zeroPart} ${morePart} So ${tf(match[i][j])}.`, insight ? 'insight' : undefined);
        continue;
      }
      const token = p[j - 1];
      const fitsLetter = i > 0 && fits(letter, token);
      match[i][j] = fitsLetter && match[i - 1][j - 1];
      grid.set(i, j, tf(match[i][j]));
      if (match[i][j]) grid.keep(i, j, 'found');
      if (quiet) continue;
      pArr.mark(j - 1, 'active');
      if (i > 0) sArr.mark(i - 1, fitsLetter ? 'found' : 'bad');
      if (fitsLetter) grid.mark(i - 1, j - 1, 'compare');
      const note = i === 0
        ? `'${token}' needs exactly one letter, but the empty prefix of s has none: F.`
        : !fitsLetter
          ? `'${letter}' doesn't fit '${token}', so these prefixes can't match: F.`
          : `'${letter}' fits '${token}'${token === '.' ? ' (a dot fits any letter)' : ''}, so the answer is whatever the shorter prefixes give: match[${i - 1}][${j - 1}] = ${tf(match[i - 1][j - 1])}.`;
      yield frame(14, note);
    }
  }

  sArr.pointer('i-1', null);
  pArr.pointer('j-1', null);
  grid.mark(m, n, match[m][n] ? 'found' : 'bad');
  const skipped = frames >= limit ? 'The animation skipped the later cells. ' : '';
  yield v.frame(
    18,
    `${skipped}match[${m}][${n}] = ${tf(match[m][n])}: the whole pattern ${match[m][n] ? 'matches' : 'does not match'} the whole string.`,
  );
  return match[m][n];
};

export default trace;
