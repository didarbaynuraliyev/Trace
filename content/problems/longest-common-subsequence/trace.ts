import type { Frame, TraceFn, Viz } from '@viz';

const LIMIT = 1500;

function* capped<R>(steps: Generator<Frame, R, void>): Generator<Frame, R, void> {
  let shown = 0;
  let last: Frame | null = null;
  for (;;) {
    const step = steps.next();
    if (step.done) {
      if (last) yield last;
      return step.value;
    }
    if (shown < LIMIT) {
      shown++;
      yield step.value;
    } else {
      last = step.value;
    }
  }
}

function* run({ text1, text2 }: { text1: string; text2: string }, v: Viz): Generator<Frame, number, void> {
  const a = v.array('text1', text1.split(''), { style: 'chars' });
  const b = v.array('text2', text2.split(''), { style: 'chars' });
  if (text2.length > text1.length) {
    yield v.frame(
      4,
      `text2 is the longer string, so call again with the two swapped. The row gets one cell per letter of the shorter string, plus one for the empty prefix.`,
    );
    [text1, text2] = [text2, text1];
    a.setAll(text1.split(''));
    b.setAll(text2.split(''));
  }
  const m = text1.length;
  const n = text2.length;
  const dp = new Array<number>(n + 1).fill(0);
  const row = v.grid('dp  (dp[j] = LCS of the text1 letters read so far and the first j letters of text2)', [dp], {
    rowLabels: ['dp'],
    colLabels: ['∅', ...text2.split('')],
  });
  const vars = v.vars();
  yield v.frame(
    6,
    `One row of ${n + 1} zeros: before any letter of text1 is read, nothing can match. The full table would have ${m + 1} such rows, but each row only ever reads the one above it.`,
  );

  let labelled = false;
  let explainedMatch = false;
  let explainedMiss = false;
  for (let i = 1; i <= m; i++) {
    let diagonal = 0;
    const x = text1[i - 1];
    a.pointer('i', i - 1).mark(i - 1, 'active');
    b.pointer('j', null);
    vars.set('diagonal', diagonal).set('above', '').mark('diagonal', 'active');
    yield v.frame(
      8,
      i === 1
        ? `Add '${x}', the first letter of text1. The row still holds the answers without it; overwrite it left to right. diagonal starts at 0, the empty-prefix column.`
        : `Add '${x}'. The row still holds the answers for "${text1.slice(0, i - 1)}". Overwrite it left to right, starting with diagonal = 0 for the empty-prefix column.`,
    );

    for (let j = 1; j <= n; j++) {
      const y = text2[j - 1];
      const above = dp[j];
      a.pointer('i', i - 1);
      b.pointer('j', j - 1);
      vars.set('above', above).set('diagonal', diagonal);
      if (x === y) {
        dp[j] = diagonal + 1;
        row.set(0, j, dp[j]).mark(0, j, 'active');
        a.mark(i - 1, 'found');
        b.mark(j - 1, 'found');
        vars.mark('diagonal', 'compare');
        const insight: boolean = !labelled && diagonal > 0;
        labelled ||= insight;
        yield v.frame(
          12,
          explainedMatch && !insight
            ? `'${x}' = '${y}': diagonal + 1 = ${diagonal} + 1 = ${dp[j]}.`
            : `Both prefixes end in '${x}': pair them and extend the answer for the two shorter prefixes. That answer is diagonal, the old dp[${j - 1}] saved just before it was overwritten: ${diagonal} + 1 = ${dp[j]}.`,
          insight ? 'insight' : undefined,
        );
        explainedMatch = true;
      } else {
        const left = dp[j - 1];
        dp[j] = Math.max(above, left);
        row.set(0, j, dp[j]).mark(0, j, 'active').mark(0, j - 1, 'compare');
        a.mark(i - 1, 'active');
        b.mark(j - 1, 'active');
        vars.mark('above', 'compare');
        yield v.frame(
          14,
          explainedMiss
            ? `'${x}' ≠ '${y}': the larger of above (${above}) and left (${left}) is ${dp[j]}.`
            : `'${x}' ≠ '${y}', so one of them is left out. Dropping '${x}' gives above = ${above}, the old dp[${j}] from the previous row. Dropping '${y}' gives left = ${left}, the new dp[${j - 1}]. Keep ${dp[j]}.`,
        );
        explainedMiss = true;
      }
      diagonal = above;
    }
  }

  a.pointer('i', null);
  b.pointer('j', null);
  row.mark(0, n, 'found');
  yield v.frame(
    19,
    `The last cell covers both whole strings: the answer is ${dp[n]}. The table was ${m + 1} × ${n + 1} cells, but only ${n + 1} were ever stored.`,
  );
  return dp[n];
}

const trace: TraceFn<{ text1: string; text2: string }> = (input, v) => capped(run(input, v));

export default trace;
