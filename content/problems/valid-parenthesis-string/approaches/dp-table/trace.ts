import type { TraceFn } from '@viz';

const FRAME_BUDGET = 1500;
const CELL_BUDGET = 3_000_000;
const frameBudget = (cells: number) => Math.max(20, Math.min(FRAME_BUDGET, Math.floor(CELL_BUDGET / Math.max(1, cells))));

const trace: TraceFn<{ s: string }> = function* ({ s }, v) {
  const n = s.length;
  const chars = v.array('s', s.split(''), { style: 'chars' });
  const grid = v.grid(
    'dp[i][open]  (T = some reading of the first i characters leaves open brackets unclosed)',
    Array.from({ length: n + 1 }, (_, i) => Array.from({ length: n + 1 }, (_, open) => (open <= i ? 'F' : ''))),
    {
      rowLabels: Array.from({ length: n + 1 }, (_, i) => (i === 0 ? 'i = 0' : `${i}  ${s[i - 1]}`)),
      colLabels: Array.from({ length: n + 1 }, (_, k) => String(k)),
    },
  );
  const vars = v.vars();
  const dp = Array.from({ length: n + 1 }, () => new Array<boolean>(n + 1).fill(false));
  let budget = frameBudget((n + 1) * (n + 1) + n);
  const live = () => budget-- > 0;
  let checked = 0;
  let skippedOnce = false;
  const list = (xs: number[]) => (xs.length === 1 ? `${xs[0]}` : `${xs.slice(0, -1).join(', ')} or ${xs[xs.length - 1]}`);

  vars.set('cells checked', 0).set('table size', `${n + 1} × ${n + 1}`);
  yield v.frame(
    4,
    `Row i lists every count of unclosed '(' that some reading of the first i characters can leave. More than i is impossible, so those cells stay blank, but the table still has ${n + 1} × ${n + 1} = ${(n + 1) * (n + 1)} cells.`,
  );

  dp[0][0] = true;
  grid.set(0, 0, 'T').keep(0, 0, 'found').mark(0, 0, 'active');
  yield v.frame(5, 'Before reading anything, 0 brackets are open: dp[0][0] = true.');

  for (let i = 0; i < n; i++) {
    const c = s[i];
    if (live()) {
      chars.pointer('i', i).mark(i, 'active');
      grid.pointer('row', i, 0);
      yield v.frame(
        7,
        c === '('
          ? `s[${i}] = '(': every count in row ${i} moves one up in row ${i + 1}.`
          : c === ')'
            ? `s[${i}] = ')': every count in row ${i} moves one down in row ${i + 1}, and 0 has nothing to close.`
            : `s[${i}] = '*': every count in row ${i} can go up one, stay, or go down one in row ${i + 1}.`,
      );
    }
    for (let open = 0; open <= i; open++) {
      checked++;
      vars.set('cells checked', checked);
      if (!dp[i][open]) {
        if (live()) {
          chars.pointer('i', i);
          grid.pointer('row', i, open).mark(i, open, 'compare');
          vars.mark('cells checked', 'active');
          yield v.frame(
            10,
            skippedOnce
              ? `dp[${i}][${open}] is false: skip it.`
              : `dp[${i}][${open}] is false: no reading of the first ${i === 1 ? 'character' : `${i} characters`} leaves ${open} open, so skip it. The loop still has to look at the cell, which is part of the O(n²) cost.`,
          );
          skippedOnce = true;
        }
        continue;
      }
      const writes: number[] = [];
      let line = 13;
      if (c !== ')') {
        dp[i + 1][open + 1] = true;
        writes.push(open + 1);
      }
      if (c === '*') {
        dp[i + 1][open] = true;
        writes.push(open);
        line = 16;
      }
      let dropped = false;
      if (c !== '(') {
        if (open > 0) {
          dp[i + 1][open - 1] = true;
          writes.push(open - 1);
          line = 19;
        } else {
          dropped = true;
        }
      }
      for (const w of writes) grid.set(i + 1, w, 'T').keep(i + 1, w, 'found');
      if (!live()) continue;
      chars.pointer('i', i).mark(i, 'active');
      grid.pointer('row', i, open).mark(i, open, 'active');
      for (const w of writes) grid.mark(i + 1, w, 'compare');
      const targets = writes.map((w) => `dp[${i + 1}][${w}]`).join(', ');
      const why = dropped ? ` Reading it as ')' with 0 open would close nothing, so that reading dies.` : '';
      yield v.frame(
        writes.length === 0 ? 18 : line,
        writes.length === 0
          ? `dp[${i}][${open}] is true, but ')' with 0 open has nothing to close, so this count leads nowhere.`
          : `dp[${i}][${open}] is true. After '${c}' the count ${open} can become ${list(writes)}: set ${targets}.${why}`,
      );
    }
  }

  const answer = dp[n][0];
  let lo = -1;
  let hi = -1;
  let gaps = false;
  for (let i = 0; i <= n; i++) {
    lo = -1;
    hi = -1;
    for (let open = 0; open <= n; open++) {
      if (!dp[i][open]) continue;
      if (lo === -1) lo = open;
      else if (open !== hi + 1) gaps = true;
      hi = open;
    }
  }
  chars.pointer('i', null);
  grid.pointer('row', null).mark(n, 0, answer ? 'found' : 'bad');
  vars.set('cells checked', checked).mark('cells checked', 'active');
  const shape = gaps
    ? ''
    : ` In every row the T cells, if any, form one unbroken run${lo === -1 ? '' : lo === hi ? `, here just ${lo} in the last row` : `, here ${lo} to ${hi} in the last row`}. That is why the best approach keeps only the two ends, lo and hi, instead of the table.`;
  yield v.frame(
    23,
    `${budget < 0 ? 'The animation skipped some steps, but the table is complete. ' : ''}dp[${n}][0] is ${answer}: ${
      answer ? 'some reading of the whole string closes every bracket' : 'no reading of the whole string ends with 0 open'
    }. That took ${checked.toLocaleString('en-US')} cell check${checked === 1 ? '' : 's'}.${shape} At n = 100 the table has 10,201 cells and the loops check 5,050 of them.`,
  );
  return answer;
};

export default trace;
