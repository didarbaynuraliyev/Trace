import type { TraceFn } from '@viz';

const FRAME_BUDGET = 1500;
const SNAPSHOT_CELLS = 2_000_000;

interface Call {
  i: number;
  j: number;
  phase: 0 | 1 | 2;
  viaS1: boolean;
}

const name = (i: number, j: number) => `can(${i}, ${j})`;
const tf = (b: boolean) => (b ? 'T' : 'F');

const trace: TraceFn<{ s1: string; s2: string; s3: string }> = function* ({ s1, s2, s3 }, v) {
  const m = s1.length;
  const n = s2.length;
  const a = v.array('s1', s1.split(''), { style: 'chars' });
  const b = v.array('s2', s2.split(''), { style: 'chars' });
  const c = v.array('s3', s3.split(''), { style: 'chars' });
  yield v.frame(
    3,
    `Every letter of s1 and s2 is used exactly once, so first compare lengths: ${m} + ${n} = ${m + n} against ${s3.length} letters in s3.`,
  );
  if (m + n !== s3.length) {
    yield v.frame(4, `The lengths differ, so s3 can't be an interleaving no matter how the letters alternate.`);
    return false;
  }

  const memo: (boolean | null)[][] = Array.from({ length: m + 1 }, () => new Array<boolean | null>(n + 1).fill(null));
  const table = v.grid(
    'memo[i][j]  (can(i, j) once known; blank = null, not solved yet)',
    memo.map((row) => row.map((): string => '')),
    { rowLabels: [...s1.split(''), 'end'], colLabels: [...s2.split(''), 'end'] },
  );
  table.keep(m, n, 'muted');
  const vars = v.vars();
  const stack = v.stack('call stack');
  let budget = Math.min(FRAME_BUDGET, Math.floor(SNAPSHOT_CELLS / ((m + 1) * (n + 1))));
  const live = () => budget-- > 0;
  const point = (i: number, j: number) => {
    a.pointer('i', i < m ? i : null);
    b.pointer('j', j < n ? j : null);
    c.pointer('k', i + j < m + n ? i + j : null).range(i + j > 0 ? 0 : null, i + j - 1);
  };

  vars.set('calls', 0).set('memo hits', 0);
  yield v.frame(
    6,
    `Same recursion as before: can(i, j) asks whether the rest of s3 can be built once i letters of s1 and j of s2 are used. Now every answer goes into memo, one cell per (i, j) pair, all null at first. The faded corner is the base case and is never stored.`,
  );

  const pending: Call[] = [{ i: 0, j: 0, phase: 0, viaS1: false }];
  let ret = false;
  let calls = 0;
  let hits = 0;
  let depth = 0;
  let explainedHit = false;
  while (pending.length > 0) {
    const call = pending[pending.length - 1];
    const { i, j } = call;
    const k = i + j;

    if (call.phase === 0) {
      calls++;
      vars.set('calls', calls);
      stack.push(name(i, j));
      depth = Math.max(depth, stack.length);
      if (i === m && j === n) {
        if (live()) {
          point(i, j);
          c.range(0, m + n - 1);
          yield v.frame(12, `${name(i, j)}: every letter of s1 and s2 is used, and all of s3 is built. Return true.`);
        }
        stack.pop();
        ret = true;
        pending.pop();
        continue;
      }
      const known = memo[i][j];
      if (known !== null) {
        hits++;
        vars.set('memo hits', hits);
        if (live()) {
          point(i, j);
          table.mark(i, j, 'found');
          vars.mark('memo hits', 'found');
          yield v.frame(
            15,
            explainedHit
              ? `${name(i, j)} is already in the memo: ${tf(known)}.`
              : `${name(i, j)} was solved earlier along another path: memo[${i}][${j}] = ${tf(known)}. Return it at once; plain recursion would redo that whole subtree here.`,
          );
          explainedHit = true;
        }
        stack.pop();
        ret = known;
        pending.pop();
        continue;
      }
      const fromS1 = i < m && s1[i] === s3[k];
      call.phase = 1;
      call.viaS1 = fromS1;
      if (fromS1) {
        if (live()) {
          point(i, j);
          a.mark(i, 'found');
          c.mark(k, 'active');
          table.mark(i, j, 'active');
          yield v.frame(20, `${name(i, j)}: not in the memo yet. s3[${k}] = '${s3[k]}' is next and s1[${i}] = '${s1[i]}' matches it, so ask ${name(i + 1, j)}.`);
        }
        pending.push({ i: i + 1, j, phase: 0, viaS1: false });
      }
      continue;
    }

    if (call.phase === 1) {
      const ok = call.viaS1 && ret;
      const fromS2 = !ok && j < n && s2[j] === s3[k];
      if (fromS2) {
        if (live()) {
          point(i, j);
          if (i < m) a.mark(i, call.viaS1 ? 'bad' : 'compare');
          b.mark(j, 'found');
          c.mark(k, 'active');
          table.mark(i, j, 'active');
          if (call.viaS1 && i + 1 <= m) table.mark(i + 1, j, 'compare');
          const s1Part = call.viaS1
            ? `Back in ${name(i, j)}: taking s1[${i}] first failed.`
            : `${name(i, j)}: not in the memo yet. s3[${k}] = '${s3[k]}' is next, and ${i < m ? `s1[${i}] = '${s1[i]}' doesn't match it` : 's1 is used up'}.`;
          yield v.frame(23, `${s1Part} s2[${j}] = '${s2[j]}' matches, so ask ${name(i, j + 1)}.`);
        }
        call.phase = 2;
        pending.push({ i, j: j + 1, phase: 0, viaS1: false });
        continue;
      }
      memo[i][j] = ok;
      table.set(i, j, tf(ok)).keep(i, j, ok ? 'found' : 'bad');
      if (live()) {
        point(i, j);
        table.mark(i, j, 'active');
        const why = ok
          ? `taking s1[${i}] led to a full interleaving, so s2 is never tried`
          : call.viaS1
            ? `taking s1[${i}] failed and ${j < n ? `s2[${j}] = '${s2[j]}' doesn't match s3[${k}]` : 's2 is used up'}`
            : `neither string can supply s3[${k}] = '${s3[k]}'`;
        const lead = call.viaS1 ? `Back in ${name(i, j)}` : `${name(i, j)}: not in the memo yet, and`;
        yield v.frame(25, `${lead}${call.viaS1 ? ':' : ''} ${why}. memo[${i}][${j}] = ${tf(ok)}, so every later ${name(i, j)} is a single lookup. Return it.`);
      }
      stack.pop();
      ret = ok;
      pending.pop();
      continue;
    }

    memo[i][j] = ret;
    table.set(i, j, tf(ret)).keep(i, j, ret ? 'found' : 'bad');
    if (live()) {
      point(i, j);
      table.mark(i, j, 'active');
      if (j + 1 <= n) table.mark(i, j + 1, 'compare');
      yield v.frame(25, `Back in ${name(i, j)}: taking s2[${j}] gave ${ret}. memo[${i}][${j}] = ${tf(ret)}. Return it.`);
    }
    stack.pop();
    pending.pop();
  }

  a.pointer('i', null);
  b.pointer('j', null);
  c.pointer('k', null).range(null);
  vars.set('calls', calls).set('memo hits', hits).mark('calls', 'active');
  yield v.frame(
    7,
    `${budget < 0 ? 'The animation skipped the later calls, but the counters are exact. ' : ''}The answer is ${ret}, after ${calls} call${calls === 1 ? '' : 's'}: each (i, j) pair is worked out at most once. The memo still has ${((m + 1) * (n + 1)).toLocaleString('en-US')} cells, and the calls went ${depth} deep; with two 100-letter strings that can reach 201.`,
  );
  return ret;
};

export default trace;
