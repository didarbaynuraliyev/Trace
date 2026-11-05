import type { TraceFn } from '@viz';

const FRAME_BUDGET = 1500;

const tf = (b: boolean) => (b ? 'T' : 'F');

const trace: TraceFn<{ s: string; p: string }> = function* ({ s, p }, v) {
  const m = s.length;
  const n = p.length;
  const sArr = v.array('s', s.split(''), { style: 'chars' });
  const pArr = v.array('p', p.split(''), { style: 'chars' });
  const match = new Array<boolean>(n + 1).fill(false);
  const row = v.grid('match  (match[j]: do the s letters read so far match the first j characters of p?)', [match.map((): string => '')], {
    rowLabels: ['match'],
    colLabels: ['∅', ...p.split('')],
  });
  const vars = v.vars();
  const fits = (c: string, token: string) => token === '.' || token === c;
  let budget = FRAME_BUDGET;
  const live = () => budget-- > 0;

  yield v.frame(
    5,
    `One row of ${n + 1} cells instead of a ${m + 1} × ${n + 1} table. Row i of the table asks whether the first i letters of s match the first j characters of p. Fill the rows one at a time, overwriting this row left to right.`,
  );

  let labelled = false;
  let explainedStar = false;
  let explainedPlain = false;
  for (let i = 0; i <= m; i++) {
    let diagonal = match[0];
    match[0] = i === 0;
    const letter = i > 0 ? s[i - 1] : '';
    row.set(0, 0, tf(match[0])).keep(0, 0, match[0] ? 'found' : null);
    vars.set('i', i).set('diagonal', tf(diagonal)).set('above', '—');
    if (live()) {
      sArr.pointer('i-1', i > 0 ? i - 1 : null);
      pArr.pointer('j-1', null);
      if (i > 0) sArr.mark(i - 1, 'active');
      row.mark(0, 0, 'active');
      yield v.frame(
        8,
        i === 0
          ? 'Row 0 is the empty prefix of s. An empty pattern matches it: match[0] = T.'
          : `Row ${i}: add '${letter}'. The row still holds row ${i - 1}. Save the old match[0] as diagonal (${tf(diagonal)}), then set match[0] = F: an empty pattern can't match ${i} letter${i === 1 ? '' : 's'}.`,
      );
    }

    for (let j = 1; j <= n; j++) {
      const above = match[j];
      vars.set('above', tf(above)).set('diagonal', tf(diagonal));
      if (p[j - 1] === '*') {
        const token = p[j - 2];
        const piece = `"${token}*"`;
        const zero = match[j - 2];
        const fitsLetter = i > 0 && fits(letter, token);
        const more = fitsLetter && above;
        match[j] = zero || more;
        row.set(0, j, tf(match[j])).keep(0, j, match[j] ? 'found' : null);
        if (live()) {
          sArr.pointer('i-1', i > 0 ? i - 1 : null);
          pArr.pointer('j-1', j - 1).mark(j - 2, 'active').mark(j - 1, 'active');
          if (i > 0) sArr.mark(i - 1, fitsLetter ? 'found' : 'bad');
          row.mark(0, j, 'active').mark(0, j - 2, 'compare');
          if (fitsLetter) vars.mark('above', 'compare');
          const zeroPart = `Zero copies: drop ${piece} and read match[${j - 2}], already the new row: ${tf(zero)}.`;
          const morePart = i === 0
            ? 'One more copy: impossible, s has no letters here.'
            : !fitsLetter
              ? `One more copy: '${letter}' doesn't fit '${token}'.`
              : `One more copy: '${letter}' fits '${token}', so let ${piece} take it and stay put: above, the old match[${j}] from row ${i - 1}, is ${tf(above)}.`;
          const insight: boolean = !labelled && more;
          labelled ||= insight;
          yield v.frame(
            14,
            explainedStar && !insight
              ? `${piece}: zero copies ${tf(zero)}, one more copy ${tf(more)}. So ${tf(match[j])}.`
              : `${piece} matches any number of '${token}'. ${zeroPart} ${morePart} So ${tf(match[j])}.`,
            insight ? 'insight' : undefined,
          );
          explainedStar = true;
        }
      } else {
        const token = p[j - 1];
        const fitsLetter = i > 0 && fits(letter, token);
        match[j] = fitsLetter && diagonal;
        row.set(0, j, tf(match[j])).keep(0, j, match[j] ? 'found' : null);
        if (live()) {
          sArr.pointer('i-1', i > 0 ? i - 1 : null);
          pArr.pointer('j-1', j - 1).mark(j - 1, 'active');
          if (i > 0) sArr.mark(i - 1, fitsLetter ? 'found' : 'bad');
          row.mark(0, j, 'active');
          if (fitsLetter) vars.mark('diagonal', 'compare');
          const note = i === 0
            ? `'${token}' needs exactly one letter, but the empty prefix of s has none: F.`
            : !fitsLetter
              ? `'${letter}' doesn't fit '${token}', so these prefixes can't match: F.`
              : explainedPlain
                ? `'${letter}' fits '${token}': diagonal = ${tf(diagonal)}.`
                : `'${letter}' fits '${token}'${token === '.' ? ' (a dot fits any letter)' : ''}, so the answer is whatever the shorter prefixes give: diagonal, the old match[${j - 1}] saved before it was overwritten, is ${tf(diagonal)}.`;
          if (fitsLetter) explainedPlain = true;
          yield v.frame(16, note);
        }
      }
      diagonal = above;
    }
  }

  sArr.pointer('i-1', null);
  pArr.pointer('j-1', null);
  row.mark(0, n, match[n] ? 'found' : 'bad');
  const skipped = budget < 0 ? 'The animation skipped the later cells. ' : '';
  yield v.frame(
    21,
    `${skipped}match[${n}] = ${tf(match[n])} after the last row: the whole pattern ${match[n] ? 'matches' : 'does not match'} the whole string.${m > 0 ? ` The table would have had ${(m + 1) * (n + 1)} cells; the row kept ${n + 1}.` : ''}`,
  );
  return match[n];
};

export default trace;
