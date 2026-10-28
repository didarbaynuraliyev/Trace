import type { TraceFn } from '@viz';

const FRAME_BUDGET = 1500;

const trace: TraceFn<{ text1: string; text2: string }> = function* ({ text1, text2 }, v) {
  const m = text1.length;
  const n = text2.length;
  const a = v.array('text1', text1.split(''), { style: 'chars' });
  const b = v.array('text2', text2.split(''), { style: 'chars' });
  const dp: number[][] = Array.from({ length: m + 1 }, () => new Array<number>(n + 1).fill(0));
  const cells = dp.map((row, i) => row.map((value, j) => (i === 0 || j === 0 ? value : '')));
  const grid = v.grid('dp  (LCS of the first i letters of text1 and the first j of text2)', cells, {
    rowLabels: ['∅', ...text1.split('')],
    colLabels: ['∅', ...text2.split('')],
  });
  yield v.frame(
    5,
    'dp[i][j] = longest common subsequence of text1[0..i) and text2[0..j). The ∅ row and column are empty prefixes, which share nothing: 0.',
  );

  let budget = FRAME_BUDGET;
  let labelled = false;
  for (let i = 1; i <= m; i++) {
    for (let j = 1; j <= n; j++) {
      const x = text1[i - 1];
      const y = text2[j - 1];
      if (x === y) {
        const diag = dp[i - 1][j - 1];
        dp[i][j] = diag + 1;
        grid.set(i, j, dp[i][j]);
        if (budget > 0) {
          budget--;
          a.pointer('i', i - 1).mark(i - 1, 'found');
          b.pointer('j', j - 1).mark(j - 1, 'found');
          grid.mark(i, j, 'active').mark(i - 1, j - 1, 'compare');
          const insight: boolean = !labelled && diag > 0;
          labelled ||= insight;
          yield v.frame(
            9,
            `Both prefixes end in '${x}': pair them and extend the best answer for the two shorter prefixes (diagonal): ${diag} + 1 = ${diag + 1}.`,
            insight ? 'insight' : undefined,
          );
        }
      } else {
        const up = dp[i - 1][j];
        const left = dp[i][j - 1];
        dp[i][j] = Math.max(up, left);
        grid.set(i, j, dp[i][j]);
        if (budget > 0) {
          budget--;
          a.pointer('i', i - 1).mark(i - 1, 'active');
          b.pointer('j', j - 1).mark(j - 1, 'active');
          grid.mark(i, j, 'active').mark(i - 1, j, 'compare').mark(i, j - 1, 'compare');
          yield v.frame(
            11,
            `'${x}' ≠ '${y}', so one of them is left out: the better of dropping '${x}' (above, ${up}) and dropping '${y}' (left, ${left}) is ${dp[i][j]}.`,
          );
        }
      }
    }
  }

  const answer = dp[m][n];
  a.pointer('i', null);
  b.pointer('j', null);
  const letters: string[] = [];
  let i = m;
  let j = n;
  while (i > 0 && j > 0) {
    if (text1[i - 1] === text2[j - 1]) {
      grid.keep(i, j, 'found');
      a.keep(i - 1, 'found');
      b.keep(j - 1, 'found');
      letters.unshift(text1[i - 1]);
      i--;
      j--;
    } else if (dp[i - 1][j] >= dp[i][j - 1]) {
      i--;
    } else {
      j--;
    }
  }
  grid.mark(m, n, 'active');
  yield v.frame(
    15,
    answer === 0
      ? 'The bottom-right cell covers both whole strings. No letter ever matched, so the answer is 0.'
      : `The bottom-right cell covers both whole strings: ${answer}. Walking back through the diagonal steps spells one such subsequence: "${letters.join('')}".`,
  );
  return answer;
};

export default trace;
