import type { TraceFn } from '@viz';

const FRAME_BUDGET = 1500;

function quote(text: string, length: number): string {
  const prefix = text.slice(0, length);
  return prefix.length > 12 ? `"…${prefix.slice(-11)}"` : `"${prefix}"`;
}

const trace: TraceFn<{ s: string; t: string }> = function* ({ s, t }, v) {
  const m = s.length;
  const n = t.length;
  const sArr = v.array('s', s.split(''), { style: 'chars' });
  const tArr = v.array('t', t.split(''), { style: 'chars' });
  const ways = new Array<number>(n + 1).fill(0);
  const row = v.grid('ways[j]  (ways the letters of s read so far spell the first j letters of t)', [ways], {
    rowLabels: ['ways'],
    colLabels: ['∅', ...t.split('')],
  });
  let budget = FRAME_BUDGET;
  const live = () => budget-- > 0;

  ways[0] = 1;
  row.set(0, 0, 1).mark(0, 0, 'active');
  yield v.frame(
    5,
    `One count per prefix of t, from the empty one to all ${n} letters. Before any letter of s is read, only the empty prefix can be spelled, by picking nothing: ways[0] = 1, the rest 0.`,
  );

  let labelled = false;
  let explainedMatch = false;
  let explainedMiss = false;
  for (let i = 0; i < m; i++) {
    const a = s[i];
    if (live()) {
      sArr.pointer('i', i).mark(i, 'active');
      if (i > 0) sArr.keep(i - 1, 'done');
      tArr.pointer('j-1', null);
      yield v.frame(
        6,
        i === 0
          ? `Read '${a}'. The row still holds the counts without it. Update it from right to left, so ways[j − 1] still has its old value when ways[j] reads it.`
          : `Read '${a}'. The row holds the counts for ${quote(s, i)}; update it from right to left.`,
      );
    }
    for (let j = n; j >= 1; j--) {
      const b = t[j - 1];
      if (a !== b) {
        if (!live()) continue;
        sArr.pointer('i', i).mark(i, 'active');
        tArr.pointer('j-1', j - 1).mark(j - 1, 'compare');
        row.mark(0, j, 'active');
        yield v.frame(
          8,
          explainedMiss
            ? `'${a}' ≠ '${b}': ways[${j}] stays ${ways[j]}.`
            : `'${a}' ≠ '${b}', so this '${a}' can't be the last letter of ${quote(t, j)}. Every way skips it, and ways[${j}] keeps its count, ${ways[j]}.`,
        );
        explainedMiss = true;
        continue;
      }
      const above = ways[j];
      const diagonal = ways[j - 1];
      ways[j] = (above + diagonal) | 0;
      row.set(0, j, ways[j]);
      if (!live()) continue;
      sArr.pointer('i', i).mark(i, 'found');
      tArr.pointer('j-1', j - 1).mark(j - 1, 'found');
      row.mark(0, j, 'active').mark(0, j - 1, 'compare');
      const insight: boolean = !labelled && above > 0 && diagonal > 0;
      labelled ||= insight;
      yield v.frame(
        9,
        explainedMatch && !insight
          ? `'${a}' = '${b}': ${above} (skip it) + ${diagonal} (use it) = ${ways[j]}.`
          : `'${a}' = '${b}', so there are two choices. Skip this '${a}': the old ways[${j}] = ${above} still counts those. Or use it as the last letter of ${quote(t, j)}: then the earlier letters must spell ${j === 1 ? 'nothing more' : quote(t, j - 1)}, ways[${j - 1}] = ${diagonal}, not updated for '${a}' yet. ${above} + ${diagonal} = ${ways[j]}.`,
        insight ? 'insight' : undefined,
      );
      explainedMatch = true;
    }
  }

  const answer = ways[n];
  sArr.pointer('i', null);
  if (m > 0) sArr.keep(m - 1, 'done');
  tArr.pointer('j-1', null);
  row.keep(0, n, answer === 0 ? 'bad' : 'found');
  yield v.frame(
    13,
    `${budget < 0 ? 'The animation skipped the later cells. ' : ''}After all of s, ways[${n}] = ${answer}: s spells t in ${answer} ${answer === 1 ? 'way' : 'ways'}. The row kept ${n + 1} counts; the full table would keep ${(m + 1) * (n + 1)}.`,
  );
  return answer;
};

export default trace;
