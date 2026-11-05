import type { TraceFn } from '@viz';

const FRAME_BUDGET = 1500;
const SNAPSHOT_CELLS = 2_000_000;
const SUPERSCRIPT = '⁰¹²³⁴⁵⁶⁷⁸⁹';

function big(x: number): string {
  if (!Number.isFinite(x)) return 'more than 10³⁰⁸';
  if (x < 1e9) return Math.round(x).toLocaleString('en-US');
  const exponent = Math.floor(Math.log10(x));
  const mantissa = (x / 10 ** exponent).toFixed(1);
  return `about ${mantissa}·10${String(exponent).split('').map((d) => SUPERSCRIPT[Number(d)]).join('')}`;
}

interface Call {
  i: number;
  j: number;
  phase: 0 | 1 | 2 | 3;
  replace: number;
  remove: number;
}

const name = (i: number, j: number) => `solve(${i}, ${j})`;

function plainCalls(word1: string, word2: string): number {
  const m = word1.length;
  const n = word2.length;
  const size = Array.from({ length: m + 1 }, () => new Array<number>(n + 1).fill(1));
  for (let i = 1; i <= m; i++) {
    for (let j = 1; j <= n; j++) {
      size[i][j] = word1[i - 1] === word2[j - 1]
        ? 1 + size[i - 1][j - 1]
        : 1 + size[i - 1][j - 1] + size[i - 1][j] + size[i][j - 1];
    }
  }
  return size[m][n];
}

const trace: TraceFn<{ word1: string; word2: string }> = function* ({ word1, word2 }, v) {
  const m = word1.length;
  const n = word2.length;
  const a = v.array('word1', word1.split(''), { style: 'chars' });
  const b = v.array('word2', word2.split(''), { style: 'chars' });
  const memo = Array.from({ length: m + 1 }, () => new Array<number>(n + 1).fill(-1));
  const table = v.grid(
    'memo[i][j]  (solve(i, j) once known; blank = -1, not solved yet)',
    memo.map((row) => row.map((): string => '')),
    { rowLabels: ['∅', ...word1.split('')], colLabels: ['∅', ...word2.split('')] },
  );
  for (let i = 0; i <= m; i++) table.keep(i, 0, 'muted');
  for (let j = 0; j <= n; j++) table.keep(0, j, 'muted');
  const vars = v.vars();
  const stack = v.stack('call stack');
  let budget = Math.min(FRAME_BUDGET, Math.floor(SNAPSHOT_CELLS / ((m + 1) * (n + 1))));
  const live = () => budget-- > 0;
  const point = (i: number, j: number) => {
    a.pointer('i-1', i > 0 ? i - 1 : null);
    b.pointer('j-1', j > 0 ? j - 1 : null);
    vars.set('replace', '—').set('delete', '—').set('insert', '—');
  };

  vars.set('calls', 0).set('memo hits', 0);
  yield v.frame(
    5,
    `The same recursion on the last letters, plus a memo with one cell per (i, j) pair, all -1 at first. The faded row and column are the empty prefixes, answered directly and never stored.`,
  );

  const pending: Call[] = [{ i: m, j: n, phase: 0, replace: 0, remove: 0 }];
  let ret = 0;
  let calls = 0;
  let hits = 0;
  let depth = 0;
  let explainedHit = false;
  let explainedMiss = false;
  while (pending.length > 0) {
    const call = pending[pending.length - 1];
    const { i, j } = call;

    if (call.phase === 0) {
      calls++;
      vars.set('calls', calls);
      stack.push(name(i, j));
      depth = Math.max(depth, stack.length);
      if (i === 0 || j === 0) {
        ret = i === 0 ? j : i;
        if (live()) {
          point(i, j);
          table.mark(i, j, 'active');
          yield v.frame(
            i === 0 ? 12 : 15,
            i === 0 && j === 0
              ? `${name(i, j)}: both prefixes are empty: 0.`
              : i === 0
                ? `${name(i, j)}: word1's prefix is empty, so insert ${j} letter${j === 1 ? '' : 's'}: ${j}.`
                : `${name(i, j)}: word2's prefix is empty, so delete ${i} letter${i === 1 ? '' : 's'}: ${i}.`,
          );
        }
        stack.pop();
        pending.pop();
        continue;
      }
      if (memo[i][j] !== -1) {
        hits++;
        ret = memo[i][j];
        vars.set('memo hits', hits);
        if (live()) {
          point(i, j);
          table.mark(i, j, 'found');
          vars.mark('memo hits', 'found');
          yield v.frame(
            18,
            explainedHit
              ? `${name(i, j)} is already in the memo: ${ret}.`
              : `${name(i, j)} was solved earlier along another branch: memo[${i}][${j}] = ${ret}. Return it at once; plain recursion would redo that whole subtree here.`,
          );
          explainedHit = true;
        }
        stack.pop();
        pending.pop();
        continue;
      }
      const x = word1[i - 1];
      const y = word2[j - 1];
      call.phase = 1;
      if (live()) {
        point(i, j);
        a.mark(i - 1, x === y ? 'found' : 'active');
        b.mark(j - 1, x === y ? 'found' : 'active');
        table.mark(i, j, 'active');
        yield v.frame(
          x === y ? 21 : 23,
          x === y
            ? `${name(i, j)}: not in the memo yet. Both prefixes end in '${x}', so keep it for free and ask ${name(i - 1, j - 1)}.`
            : explainedMiss
              ? `${name(i, j)}: not in the memo yet. '${x}' ≠ '${y}'. Replace first: ask ${name(i - 1, j - 1)}.`
              : `${name(i, j)}: not in the memo yet. '${x}' ≠ '${y}', so try all three edits. Replace '${x}' with '${y}' first: ask ${name(i - 1, j - 1)}.`,
        );
        if (x !== y) explainedMiss = true;
      }
      pending.push({ i: i - 1, j: j - 1, phase: 0, replace: 0, remove: 0 });
      continue;
    }

    const x = word1[i - 1];
    const y = word2[j - 1];
    if (call.phase === 1 && x === y) {
      memo[i][j] = ret;
      table.set(i, j, ret).keep(i, j, 'done');
      if (live()) {
        point(i, j);
        table.mark(i, j, 'active');
        if (i > 1 && j > 1) table.mark(i - 1, j - 1, 'compare');
        yield v.frame(21, `Back in ${name(i, j)}: memo[${i}][${j}] = ${ret}, the edits for the shorter prefixes. Stored, so every later ${name(i, j)} is one lookup.`);
      }
      stack.pop();
      pending.pop();
      continue;
    }
    if (call.phase === 1) {
      call.replace = ret;
      call.phase = 2;
      if (live()) {
        point(i, j);
        table.mark(i, j, 'active');
        vars.set('replace', 1 + ret).mark('replace', 'compare');
        yield v.frame(24, `Back in ${name(i, j)}: replace costs 1 + ${ret} = ${1 + ret}. Now delete '${x}': ask ${name(i - 1, j)}.`);
      }
      pending.push({ i: i - 1, j, phase: 0, replace: 0, remove: 0 });
      continue;
    }
    if (call.phase === 2) {
      call.remove = ret;
      call.phase = 3;
      if (live()) {
        point(i, j);
        table.mark(i, j, 'active');
        vars.set('replace', 1 + call.replace).set('delete', 1 + ret).mark('delete', 'compare');
        yield v.frame(25, `Back in ${name(i, j)}: delete costs 1 + ${ret} = ${1 + ret}. Now insert '${y}': ask ${name(i, j - 1)}.`);
      }
      pending.push({ i, j: j - 1, phase: 0, replace: 0, remove: 0 });
      continue;
    }
    const best = 1 + Math.min(call.replace, Math.min(call.remove, ret));
    memo[i][j] = best;
    table.set(i, j, best).keep(i, j, 'done');
    if (live()) {
      point(i, j);
      table.mark(i, j, 'active');
      vars.set('replace', 1 + call.replace).set('delete', 1 + call.remove).set('insert', 1 + ret).mark('insert', 'compare');
      yield v.frame(
        26,
        `Back in ${name(i, j)}: insert costs 1 + ${ret} = ${1 + ret}. memo[${i}][${j}] = min(${1 + call.replace}, ${1 + call.remove}, ${1 + ret}) = ${best}. Stored, so every later ${name(i, j)} is one lookup.`,
      );
    }
    stack.pop();
    ret = best;
    pending.pop();
  }

  point(0, 0);
  if (m > 0 && n > 0) table.mark(m, n, 'found');
  vars.set('calls', calls).set('memo hits', hits).mark('calls', 'active');
  yield v.frame(
    7,
    `${budget < 0 ? 'The animation skipped the later calls, but the counters are exact. ' : ''}The answer is ${ret}, after ${calls} call${calls === 1 ? '' : 's'}: each (i, j) pair is worked out at most once. Plain recursion needs ${big(plainCalls(word1, word2))} here. The memo still has ${big((m + 1) * (n + 1))} cells, and the calls went ${depth} deep; two 500-letter words can take them about 1000 deep.`,
  );
  return ret;
};

export default trace;
