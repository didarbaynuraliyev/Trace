import type { TraceFn } from '@viz';

const FRAME_BUDGET = 1500;

const tf = (b: boolean) => (b ? 'T' : 'F');

const trace: TraceFn<{ s1: string; s2: string; s3: string }> = function* ({ s1, s2, s3 }, v) {
  const a = v.array('s1', s1.split(''), { style: 'chars' });
  const b = v.array('s2', s2.split(''), { style: 'chars' });
  const c = v.array('s3', s3.split(''), { style: 'chars' });
  let budget = FRAME_BUDGET;
  const live = () => budget-- > 0;

  if (s2.length > s1.length) {
    yield v.frame(
      4,
      `s2 is the longer string, so call again with the two swapped. Which string is called s1 doesn't change the answer, and the row will get one cell per letter of the shorter one.`,
    );
    [s1, s2] = [s2, s1];
    a.setAll(s1.split(''));
    b.setAll(s2.split(''));
  }
  const m = s1.length;
  const n = s2.length;
  yield v.frame(
    8,
    `Every letter of s1 and s2 is used exactly once, so first compare lengths: ${m} + ${n} = ${m + n} against ${s3.length} letters in s3.`,
  );
  if (m + n !== s3.length) {
    yield v.frame(9, `The lengths differ, so s3 can't be an interleaving no matter how the letters alternate.`);
    return false;
  }

  const dp = new Array<boolean>(n + 1).fill(false);
  const row = v.grid('dp  (dp[j]: can the s1 letters read so far and the first j of s2 build s3[0..i+j)?)', [dp.map((): string => '')], {
    rowLabels: ['dp'],
    colLabels: ['∅', ...s2.split('')],
  });
  const vars = v.vars();
  dp[0] = true;
  row.set(0, 0, 'T').keep(0, 0, 'found').mark(0, 0, 'active');
  vars.set('i', 0);
  yield v.frame(
    12,
    `One row of ${n + 1} cells instead of a ${m + 1} × ${n + 1} table. Row i of the table asks whether the first i letters of s1 and the first j of s2 build the first i + j letters of s3. Using nothing builds the empty prefix: dp[0] = T.`,
  );

  let labelled = false;
  let explained = false;
  for (let i = 0; i <= m; i++) {
    vars.set('i', i);
    if (i > 0 && live()) {
      a.pointer('i', i - 1).mark(i - 1, 'active');
      b.pointer('j', null);
      c.pointer('k', null).range(null);
      yield v.frame(
        13,
        `Row ${i}: now ${i} letter${i === 1 ? '' : 's'} of s1 may be used. The row still holds row ${i - 1}; overwrite it left to right, so each dp[j] is the cell above until the moment it is replaced.`,
      );
    }
    for (let j = 0; j <= n; j++) {
      if (i === 0 && j === 0) continue;
      const k = i + j - 1;
      const target = s3[k];
      const above = dp[j];
      const left = j > 0 ? dp[j - 1] : false;
      const fromS1 = i > 0 && above && s1[i - 1] === target;
      const fromS2 = j > 0 && left && s2[j - 1] === target;
      dp[j] = fromS1 || fromS2;
      row.set(0, j, tf(dp[j])).keep(0, j, dp[j] ? 'found' : null);
      if (!live()) continue;

      c.range(0, k).pointer('k', k).mark(k, 'active');
      a.pointer('i', i > 0 ? i - 1 : null);
      b.pointer('j', j > 0 ? j - 1 : null);
      row.mark(0, j, 'active');
      if (i > 0) a.mark(i - 1, fromS1 ? 'found' : 'compare');
      if (j > 0) {
        row.mark(0, j - 1, 'compare');
        b.mark(j - 1, fromS2 ? 'found' : 'compare');
      }
      vars.set('above', i > 0 ? tf(above) : '—').set('left', j > 0 ? tf(left) : '—');

      const reason = (has: boolean, prev: boolean, letter: string, cell: string, source: string) =>
        !has
          ? `no, this cell uses no letter of ${source}`
          : !prev
            ? `no, ${cell} is F`
            : letter !== target
              ? `no, '${letter}' ≠ '${target}'`
              : `yes, ${cell} is T and '${letter}' matches`;
      const viaS1 = reason(i > 0, above, i > 0 ? s1[i - 1] : '', `the old dp[${j}] (above)`, 's1');
      const viaS2 = reason(j > 0, left, j > 0 ? s2[j - 1] : '', `the new dp[${j - 1}] (left)`, 's2');
      const insight: boolean = !labelled && fromS1 && fromS2;
      labelled ||= insight;
      const note = insight
        ? `s3[${k}] = '${target}' can come from either string. From s1? ${viaS1}. From s2? ${viaS2}. The row keeps both splits alive instead of committing to one.`
        : explained
          ? `s3[${k}] = '${target}'. From s1? ${viaS1}. From s2? ${viaS2}. dp[${j}] = ${tf(dp[j])}.`
          : `s3[${k}] = '${target}', the last letter of the prefix. From s1? ${viaS1}. From s2? ${viaS2}. So dp[${j}] = ${tf(dp[j])}.`;
      explained = true;
      if (fromS1 || fromS2) vars.mark(fromS1 ? 'above' : 'left', 'found');
      yield v.frame(fromS1 ? 18 : fromS2 ? 19 : 20, note, insight ? 'insight' : undefined);
    }
  }

  const answer = dp[n];
  a.pointer('i', null);
  b.pointer('j', null);
  c.pointer('k', null).range(null);
  row.keep(0, n, answer ? 'found' : 'bad').mark(0, n, 'active');
  const skipped = budget < 0 ? 'The animation skipped the later cells. ' : '';
  yield v.frame(
    23,
    answer
      ? `${skipped}dp[${n}] is T after the last row: all of s1 and all of s2 merge into the whole of s3. The table would have had ${(m + 1) * (n + 1)} cells; the row kept ${n + 1}.`
      : `${skipped}dp[${n}] is F after the last row: no way of alternating between s1 and s2 spells out all of s3. The table would have had ${(m + 1) * (n + 1)} cells; the row kept ${n + 1}.`,
  );
  return answer;
};

export default trace;
