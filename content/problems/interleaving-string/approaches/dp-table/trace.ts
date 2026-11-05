import type { TraceFn } from '@viz';

const FRAME_BUDGET = 1500;

const trace: TraceFn<{ s1: string; s2: string; s3: string }> = function* ({ s1, s2, s3 }, v) {
  const m = s1.length;
  const n = s2.length;
  const a = v.array('s1', s1.split(''), { style: 'chars' });
  const b = v.array('s2', s2.split(''), { style: 'chars' });
  const c = v.array('s3', s3.split(''), { style: 'chars' });

  yield v.frame(
    5,
    `Every letter of s1 and s2 is used exactly once, so first compare lengths: ${m} + ${n} = ${m + n} against ${s3.length} letters in s3.`,
  );
  if (m + n !== s3.length) {
    yield v.frame(6, `The lengths differ, so s3 can't be an interleaving no matter how the letters alternate.`);
    return false;
  }

  const dp: boolean[][] = Array.from({ length: m + 1 }, () => new Array<boolean>(n + 1).fill(false));
  const blank = dp.map((row) => row.map((): string => ''));
  const grid = v.grid('dp  (can s1[0..i) and s2[0..j) build s3[0..i+j)?)', blank, {
    rowLabels: ['∅', ...s1.split('')],
    colLabels: ['∅', ...s2.split('')],
  });
  dp[0][0] = true;
  grid.set(0, 0, 'T').keep(0, 0, 'found').mark(0, 0, 'active');
  yield v.frame(
    9,
    'dp[i][j] asks: can the first i letters of s1 and the first j of s2 be merged into the first i + j letters of s3? Using nothing builds the empty prefix: T.',
  );

  let budget = FRAME_BUDGET;
  let labelled = false;
  for (let i = 0; i <= m; i++) {
    for (let j = 0; j <= n; j++) {
      if (i === 0 && j === 0) continue;
      const k = i + j - 1;
      const target = s3[k];
      const fromS1 = i > 0 && dp[i - 1][j] && s1[i - 1] === target;
      const fromS2 = j > 0 && dp[i][j - 1] && s2[j - 1] === target;
      dp[i][j] = fromS1 || fromS2;
      grid.set(i, j, dp[i][j] ? 'T' : 'F');
      if (dp[i][j]) grid.keep(i, j, 'found');
      if (budget <= 0) continue;
      budget--;

      c.range(0, k).pointer('k', k).mark(k, 'active');
      a.pointer('i', i > 0 ? i - 1 : null);
      b.pointer('j', j > 0 ? j - 1 : null);
      grid.mark(i, j, 'active');
      if (i > 0) {
        grid.mark(i - 1, j, 'compare');
        a.mark(i - 1, fromS1 ? 'found' : 'compare');
      }
      if (j > 0) {
        grid.mark(i, j - 1, 'compare');
        b.mark(j - 1, fromS2 ? 'found' : 'compare');
      }

      const reason = (has: boolean, prev: boolean, letter: string, cell: string, source: string) =>
        !has
          ? `no, this cell uses no letter of ${source}`
          : !prev
            ? `no, ${cell} is F`
            : letter !== target
              ? `no, '${letter}' ≠ '${target}'`
              : `yes, ${cell} is T and '${letter}' matches`;
      const viaS1 = reason(i > 0, i > 0 && dp[i - 1][j], i > 0 ? s1[i - 1] : '', `dp[${i - 1}][${j}]`, 's1');
      const viaS2 = reason(j > 0, j > 0 && dp[i][j - 1], j > 0 ? s2[j - 1] : '', `dp[${i}][${j - 1}]`, 's2');
      const insight: boolean = !labelled && fromS1 && fromS2;
      labelled ||= insight;
      const note = insight
        ? `s3[${k}] = '${target}' can come from s1 (${viaS1}) or from s2 (${viaS2}). The table keeps both splits alive instead of committing to one.`
        : `s3[${k}] = '${target}'. From s1? ${viaS1}. From s2? ${viaS2}. So dp[${i}][${j}] = ${dp[i][j] ? 'T' : 'F'}.`;
      yield v.frame(fromS1 ? 13 : fromS2 ? 16 : j > 0 ? 15 : 12, note, insight ? 'insight' : undefined);
    }
  }

  const answer = dp[m][n];
  a.pointer('i', null);
  b.pointer('j', null);
  c.pointer('k', null).range(null);
  grid.keep(m, n, answer ? 'found' : 'bad').mark(m, n, 'active');
  yield v.frame(
    20,
    answer
      ? `dp[${m}][${n}] is T: all of s1 and all of s2 merge into the whole of s3.`
      : `dp[${m}][${n}] is F: no way of alternating between s1 and s2 spells out all of s3.`,
  );
  return answer;
};

export default trace;
