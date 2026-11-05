import type { TraceFn } from '@viz';

const FRAME_BUDGET = 1500;

const quote = (w: string) => (w.length <= 24 ? `"${w}"` : `the first ${w.length} letters`);

const trace: TraceFn<{ word1: string; word2: string }> = function* ({ word1, word2 }, v) {
  const a = v.array('word1', word1.split(''), { style: 'chars' });
  const b = v.array('word2', word2.split(''), { style: 'chars' });
  let budget = FRAME_BUDGET;
  const live = () => budget-- > 0;

  if (word2.length > word1.length) {
    yield v.frame(
      4,
      `word2 is the longer word, so call again with the two swapped. The answer is the same both ways (every insert becomes a delete and back), and the row will get one cell per letter of the shorter word.`,
    );
    [word1, word2] = [word2, word1];
    a.setAll(word1.split(''));
    b.setAll(word2.split(''));
  }
  const m = word1.length;
  const n = word2.length;
  const dist = Array.from({ length: n + 1 }, (_, j) => j);
  const row = v.grid('dist  (dist[j]: fewest edits from the word1 letters read so far to the first j of word2)', [dist.map((x): number | string => x)], {
    rowLabels: ['dist'],
    colLabels: ['∅', ...word2.split('')],
  });
  const vars = v.vars();
  for (let j = 0; j <= n; j++) row.mark(0, j, 'active');
  vars.set('i', 0);
  yield v.frame(
    10,
    `One row of ${n + 1} number${n === 0 ? '' : 's'} instead of a ${m + 1} × ${n + 1} table. Row 0 uses no letter of word1, so building j letters of word2 takes exactly j insertions.`,
  );

  let labelled = false;
  let explainedMatch = false;
  let explainedMiss = false;
  for (let i = 1; i <= m; i++) {
    let diagonal = dist[0];
    dist[0] = i;
    const x = word1[i - 1];
    row.set(0, 0, i);
    vars.set('i', i).set('diagonal', diagonal).set('above', '—');
    if (live()) {
      a.pointer('i-1', i - 1).mark(i - 1, 'active');
      b.pointer('j-1', null);
      row.mark(0, 0, 'active');
      vars.mark('diagonal', 'active');
      yield v.frame(
        14,
        i === 1
          ? `Add '${x}', the first letter of word1. The row still holds row 0. Save the old dist[0] = ${diagonal} as diagonal, then set dist[0] = ${i}: turning ${i} letter into nothing takes ${i} deletion.`
          : `Add '${x}'. The row still holds the answers for ${quote(word1.slice(0, i - 1))}. Save the old dist[0] = ${diagonal} as diagonal, then set dist[0] = ${i}: ${i} deletions.`,
      );
    }

    for (let j = 1; j <= n; j++) {
      const y = word2[j - 1];
      const above = dist[j];
      const left = dist[j - 1];
      vars.set('above', above).set('diagonal', diagonal);
      if (x === y) {
        dist[j] = diagonal;
        row.set(0, j, dist[j]);
        if (live()) {
          a.pointer('i-1', i - 1).mark(i - 1, 'found');
          b.pointer('j-1', j - 1).mark(j - 1, 'found');
          row.mark(0, j, 'active');
          vars.mark('diagonal', 'found');
          yield v.frame(
            18,
            explainedMatch
              ? `'${x}' = '${y}': keep it for free, dist[${j}] = diagonal = ${dist[j]}.`
              : `Both prefixes end in '${x}', so keep that letter for free and solve the rest: dist[${j}] = diagonal = ${dist[j]}, the old dist[${j - 1}] saved before it was overwritten.`,
          );
          explainedMatch = true;
        }
      } else {
        dist[j] = 1 + Math.min(diagonal, Math.min(above, left));
        row.set(0, j, dist[j]);
        if (live()) {
          a.pointer('i-1', i - 1).mark(i - 1, 'active');
          b.pointer('j-1', j - 1).mark(j - 1, 'active');
          row.mark(0, j, 'active').mark(0, j - 1, 'compare');
          vars.mark('diagonal', 'compare').mark('above', 'compare');
          const insight: boolean = !labelled && i >= 2 && j >= 2;
          labelled ||= insight;
          const best = diagonal <= above && diagonal <= left ? 'replace' : above <= left ? 'delete' : 'insert';
          yield v.frame(
            20,
            explainedMiss && !insight
              ? `'${x}' ≠ '${y}': 1 + min(replace ${diagonal}, delete ${above}, insert ${left}) = ${dist[j]}.`
              : `'${x}' ≠ '${y}', so one edit must fix the end. Replace: 1 + diagonal = ${1 + diagonal}. Delete '${x}': 1 + above (the old dist[${j}]) = ${1 + above}. Insert '${y}': 1 + left (the new dist[${j - 1}]) = ${1 + left}. Cheapest is ${best}: ${dist[j]}.`,
            insight ? 'insight' : undefined,
          );
          explainedMiss = true;
        }
      }
      diagonal = above;
    }
  }

  a.pointer('i-1', null);
  b.pointer('j-1', null);
  row.keep(0, n, 'found').mark(0, n, 'active');
  const skipped = budget < 0 ? 'The animation skipped the later cells. ' : '';
  yield v.frame(
    25,
    `${skipped}dist[${n}] = ${dist[n]} after the last row: that many edits turn word1 into word2.${m > 0 ? ` The table would have had ${(m + 1) * (n + 1)} cells; the row kept ${n + 1}.` : ''}`,
  );
  return dist[n];
};

export default trace;
