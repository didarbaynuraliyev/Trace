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
  phase: 0 | 1 | 2;
}

const name = (i: number, j: number) => `matches(${i}, ${j})`;
const tf = (b: boolean) => (b ? 'T' : 'F');

function plainCalls(s: string, p: string): number {
  const m = s.length;
  const n = p.length;
  const fits = (i: number, j: number) => i < m && (p[j] === '.' || p[j] === s[i]);
  const value = Array.from({ length: m + 2 }, () => new Array<boolean>(n + 2).fill(false));
  const size = Array.from({ length: m + 2 }, () => new Array<number>(n + 2).fill(0));
  for (let i = m; i >= 0; i--) {
    for (let j = n; j >= 0; j--) {
      if (j === n) {
        value[i][j] = i === m;
        size[i][j] = 1;
      } else if (p[j] === '*') {
        continue;
      } else if (j + 1 < n && p[j + 1] === '*') {
        value[i][j] = value[i][j + 2];
        size[i][j] = 1 + size[i][j + 2];
        if (!value[i][j] && fits(i, j)) {
          value[i][j] = value[i + 1][j];
          size[i][j] += size[i + 1][j];
        }
      } else {
        value[i][j] = fits(i, j) && value[i + 1][j + 1];
        size[i][j] = 1 + (fits(i, j) ? size[i + 1][j + 1] : 0);
      }
    }
  }
  return size[0][0];
}

const trace: TraceFn<{ s: string; p: string }> = function* ({ s, p }, v) {
  const m = s.length;
  const n = p.length;
  const sArr = v.array('s', s.split(''), { style: 'chars' });
  const pArr = v.array('p', p.split(''), { style: 'chars' });
  const fits = (i: number, j: number) => i < m && (p[j] === '.' || p[j] === s[i]);
  const starred = (j: number) => j + 1 < n && p[j + 1] === '*';
  const memo: (boolean | null)[][] = Array.from({ length: m + 1 }, () => new Array<boolean | null>(n + 1).fill(null));
  const table = v.grid(
    'memo[i][j]  (matches(i, j) once known: s from s[i] on against p from p[j] on; blank = null)',
    memo.map((row) => row.map((): string => '')),
    { rowLabels: [...s.split(''), 'end'], colLabels: [...p.split(''), 'end'] },
  );
  for (let j = 0; j <= n; j++) {
    if (j < n && p[j] !== '*') continue;
    for (let i = 0; i <= m; i++) table.keep(i, j, 'muted');
  }
  const vars = v.vars();
  const stack = v.stack('call stack');
  let budget = Math.min(FRAME_BUDGET, Math.floor(SNAPSHOT_CELLS / ((m + 1) * (n + 1))));
  const live = () => budget-- > 0;
  const point = (i: number, j: number) => {
    sArr.pointer('i', i < m ? i : null).range(i > 0 ? 0 : null, i - 1);
    pArr.pointer('j', j < n ? j : null);
  };

  vars.set('calls', 0).set('memo hits', 0);
  yield v.frame(
    3,
    `The same backtracking from the front, plus a memo with one cell per (i, j) pair, all null at first. Faded columns are never stored: the "end" column is the base case, and a star is always read together with the piece before it.`,
  );

  const pending: Call[] = [{ i: 0, j: 0, phase: 0 }];
  let ret = false;
  let calls = 0;
  let hits = 0;
  let depth = 0;
  let explainedHit = false;
  let explainedStar = false;
  while (pending.length > 0) {
    const call = pending[pending.length - 1];
    const { i, j } = call;
    let store: string | null = null;
    let failS = false;
    let failP = false;

    if (call.phase === 0) {
      calls++;
      vars.set('calls', calls);
      stack.push(name(i, j));
      depth = Math.max(depth, stack.length);
      if (j === n) {
        ret = i === m;
        if (live()) {
          point(i, j);
          table.mark(i, j, ret ? 'found' : 'bad');
          yield v.frame(
            9,
            ret
              ? `${name(i, j)}: the pattern is used up and so is s. Return true.`
              : `${name(i, j)}: the pattern is used up, but ${m - i} letter${m - i === 1 ? '' : 's'} of s ${m - i === 1 ? 'is' : 'are'} left. Return false.`,
          );
        }
        stack.pop();
        pending.pop();
        continue;
      }
      const known = memo[i][j];
      if (known !== null) {
        hits++;
        ret = known;
        vars.set('memo hits', hits);
        if (live()) {
          point(i, j);
          table.mark(i, j, 'found');
          vars.mark('memo hits', 'found');
          yield v.frame(
            12,
            explainedHit
              ? `${name(i, j)} is already in the memo: ${tf(known)}.`
              : `${name(i, j)} was solved earlier along another path: memo[${i}][${j}] = ${tf(known)}. Return it at once; plain backtracking would redo that whole subtree here.`,
          );
          explainedHit = true;
        }
        stack.pop();
        pending.pop();
        continue;
      }
      if (starred(j)) {
        call.phase = 1;
        if (live()) {
          point(i, j);
          pArr.mark(j, 'active').mark(j + 1, 'active');
          table.mark(i, j, 'active');
          yield v.frame(
            17,
            explainedStar
              ? `${name(i, j)}: not in the memo yet. "${p[j]}*": zero copies first, ask ${name(i, j + 2)}.`
              : `${name(i, j)}: not in the memo yet. p[${j}] is "${p[j]}*", so try zero copies first: skip it and ask ${name(i, j + 2)}.`,
          );
          explainedStar = true;
        }
        pending.push({ i, j: j + 2, phase: 0 });
        continue;
      }
      if (fits(i, j)) {
        call.phase = 2;
        if (live()) {
          point(i, j);
          sArr.mark(i, 'found');
          pArr.mark(j, 'found');
          table.mark(i, j, 'active');
          yield v.frame(19, `${name(i, j)}: not in the memo yet. '${s[i]}' fits '${p[j]}'${p[j] === '.' ? ' (a dot fits any letter)' : ''}, so both move on: ask ${name(i + 1, j + 1)}.`);
        }
        pending.push({ i: i + 1, j: j + 1, phase: 0 });
        continue;
      }
      ret = false;
      store = `${name(i, j)}: not in the memo yet. '${p[j]}' needs one letter, ${i < m ? `and '${s[i]}' doesn't fit` : 'but s is used up'}.`;
      failS = i < m;
      failP = true;
    } else if (call.phase === 1) {
      if (ret) {
        store = `Back in ${name(i, j)}: zero copies of "${p[j]}*" worked.`;
      } else if (fits(i, j)) {
        call.phase = 2;
        if (live()) {
          point(i, j);
          sArr.mark(i, 'found');
          pArr.mark(j, 'active').mark(j + 1, 'active');
          table.mark(i, j, 'active');
          if (j + 2 < n) table.mark(i, j + 2, 'compare');
          yield v.frame(17, `Back in ${name(i, j)}: zero copies failed. '${s[i]}' fits '${p[j]}', so let "${p[j]}*" take it and stay on the star: ask ${name(i + 1, j)}.`);
        }
        pending.push({ i: i + 1, j, phase: 0 });
        continue;
      } else {
        store = `Back in ${name(i, j)}: zero copies failed, and "${p[j]}*" can't take ${i < m ? `'${s[i]}'` : 'a letter, s is used up'}.`;
        failS = i < m;
      }
    } else {
      store = `Back in ${name(i, j)}: that gave ${ret}.`;
    }

    memo[i][j] = ret;
    table.set(i, j, tf(ret)).keep(i, j, ret ? 'found' : 'bad');
    if (live()) {
      point(i, j);
      table.mark(i, j, 'active');
      if (failS) sArr.mark(i, 'bad');
      if (failP) pArr.mark(j, 'bad');
      yield v.frame(21, `${store} memo[${i}][${j}] = ${tf(ret)}, so every later ${name(i, j)} is one lookup. Return it.`);
    }
    stack.pop();
    pending.pop();
  }

  sArr.pointer('i', null).range(null);
  pArr.pointer('j', null);
  vars.set('calls', calls).set('memo hits', hits).mark('calls', 'active');
  yield v.frame(
    4,
    `${budget < 0 ? 'The animation skipped the later calls, but the counters are exact. ' : ''}The answer is ${ret}, after ${big(calls)} call${calls === 1 ? '' : 's'}: each (i, j) pair is worked out at most once. Plain backtracking needs ${big(plainCalls(s, p))} here. The memo still has ${big((m + 1) * (n + 1))} cells, and the calls went ${big(depth)} deep; 1000 letters against a 1000-character pattern can take them about 2000 deep.`,
  );
  return ret;
};

export default trace;
