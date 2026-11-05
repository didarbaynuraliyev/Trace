import type { TraceFn } from '@viz';

const FRAME_BUDGET = 1500;
const GRID_LIMIT = 400;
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
  line: number;
  phase: 0 | 1 | 2 | 3;
  replace: number;
  remove: number;
}

const name = (i: number, j: number) => `solve(${i}, ${j})`;

const trace: TraceFn<{ word1: string; word2: string }> = function* ({ word1, word2 }, v) {
  const m = word1.length;
  const n = word2.length;
  const a = v.array('word1', word1.split(''), { style: 'chars' });
  const b = v.array('word2', word2.split(''), { style: 'chars' });

  const value = Array.from({ length: m + 1 }, (_, i) => Array.from({ length: n + 1 }, (_, j) => (i === 0 ? j : j === 0 ? i : 0)));
  const size = Array.from({ length: m + 1 }, () => new Array<number>(n + 1).fill(1));
  for (let i = 1; i <= m; i++) {
    for (let j = 1; j <= n; j++) {
      if (word1[i - 1] === word2[j - 1]) {
        value[i][j] = value[i - 1][j - 1];
        size[i][j] = 1 + size[i - 1][j - 1];
      } else {
        value[i][j] = 1 + Math.min(value[i - 1][j - 1], value[i - 1][j], value[i][j - 1]);
        size[i][j] = 1 + size[i - 1][j - 1] + size[i - 1][j] + size[i][j - 1];
      }
    }
  }
  const children = (i: number, j: number): [number, number][] => {
    if (i === 0 || j === 0) return [];
    if (word1[i - 1] === word2[j - 1]) return [[i - 1, j - 1]];
    return [[i - 1, j - 1], [i - 1, j], [i, j - 1]];
  };

  const counts = Array.from({ length: m + 1 }, () => new Array<number>(n + 1).fill(0));
  const asked = (m + 1) * (n + 1) <= GRID_LIMIT
    ? v.grid(
      'times solve(i, j) ran  (row i = first i letters of word1, column j = first j of word2)',
      counts.map((row) => row.map((): string => '')),
      { rowLabels: ['∅', ...word1.split('')], colLabels: ['∅', ...word2.split('')] },
    )
    : null;
  const vars = v.vars();
  const stack = v.stack('call stack');
  let budget = FRAME_BUDGET;
  const live = () => budget-- > 0;

  const show = (i: number, j: number) => {
    const now = counts[i][j];
    asked?.set(i, j, now < 1e9 ? now : big(now));
    if (now > 1) asked?.keep(i, j, 'bad');
  };
  const addSubtree = (i0: number, j0: number) => {
    if (!asked) return;
    const ways = Array.from({ length: m + 1 }, () => new Array<number>(n + 1).fill(0));
    ways[i0][j0] = 1;
    for (let i = i0; i >= 0; i--) {
      for (let j = j0; j >= 0; j--) {
        if (ways[i][j] === 0) continue;
        counts[i][j] += ways[i][j];
        show(i, j);
        for (const [x, y] of children(i, j)) ways[x][y] += ways[i][j];
      }
    }
  };
  const point = (i: number, j: number) => {
    a.pointer('i-1', i > 0 ? i - 1 : null);
    b.pointer('j-1', j > 0 ? j - 1 : null);
    vars.set('replace', '—').set('delete', '—').set('insert', '—');
  };

  vars.set('calls', 0);
  yield v.frame(
    3,
    `solve(i, j) is the fewest edits that turn the first i letters of word1 into the first j letters of word2. It looks only at the last letters: equal ones are free, different ones try replace, delete and insert. Start with both whole words: ${name(m, n)}.`,
  );

  const pending: Call[] = [{ i: m, j: n, line: 3, phase: 0, replace: 0, remove: 0 }];
  let ret = 0;
  let calls = 0;
  let stopped = false;
  let explained = false;
  while (pending.length > 0) {
    if (budget <= 0) {
      stopped = true;
      break;
    }
    const call = pending[pending.length - 1];
    const { i, j } = call;

    if (call.phase === 0) {
      if (counts[i][j] > 0) {
        calls += size[i][j];
        addSubtree(i, j);
        vars.set('calls', big(calls));
        if (live()) {
          point(i, j);
          asked?.mark(i, j, 'bad');
          vars.mark('calls', 'bad');
          yield v.frame(
            call.line,
            size[i][j] === 1
              ? `${name(i, j)} again. It answers ${value[i][j]} at once, but it is still one more call.`
              : `${name(i, j)} again. Its answer (${value[i][j]}) was worked out before, but nothing remembers it, so all ${big(size[i][j])} calls of its subtree run again.`,
          );
        }
        ret = value[i][j];
        pending.pop();
        continue;
      }
      calls++;
      counts[i][j]++;
      show(i, j);
      vars.set('calls', big(calls));
      stack.push(name(i, j));
      if (i === 0 || j === 0) {
        if (live()) {
          point(i, j);
          asked?.mark(i, j, 'found');
          yield v.frame(
            i === 0 ? 8 : 11,
            i === 0
              ? j === 0
                ? `${name(i, j)}: both prefixes are empty, so nothing is left to fix: 0.`
                : `${name(i, j)}: word1's prefix is empty, so insert all ${j} letter${j === 1 ? '' : 's'}: ${j}.`
              : `${name(i, j)}: word2's prefix is empty, so delete all ${i} letter${i === 1 ? '' : 's'}: ${i}.`,
          );
        }
        stack.pop();
        ret = i === 0 ? j : i;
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
        asked?.mark(i, j, 'active');
        yield v.frame(
          x === y ? 14 : 16,
          x === y
            ? `${name(i, j)}: both prefixes end in '${x}', so keep it for free and ask ${name(i - 1, j - 1)}.`
            : explained
              ? `${name(i, j)}: '${x}' ≠ '${y}'. Replace first: ask ${name(i - 1, j - 1)}.`
              : `${name(i, j)}: '${x}' ≠ '${y}', so one edit must fix the end, and plain recursion tries all three. Replace '${x}' with '${y}' first: ask ${name(i - 1, j - 1)}.`,
        );
        if (x !== y) explained = true;
      }
      pending.push({ i: i - 1, j: j - 1, line: x === y ? 14 : 16, phase: 0, replace: 0, remove: 0 });
      continue;
    }

    const x = word1[i - 1];
    const y = word2[j - 1];
    if (call.phase === 1 && x === y) {
      if (live()) {
        point(i, j);
        asked?.mark(i, j, 'found');
        yield v.frame(14, `Back in ${name(i, j)}: the free '${x}' plus ${ret} edit${ret === 1 ? '' : 's'} for the rest: ${name(i, j)} = ${ret}. Return it.`);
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
        asked?.mark(i, j, 'active');
        vars.set('replace', 1 + ret).mark('replace', 'compare');
        yield v.frame(17, `Back in ${name(i, j)}: replace costs 1 + ${ret} = ${1 + ret}. Now delete '${x}': ask ${name(i - 1, j)}.`);
      }
      pending.push({ i: i - 1, j, line: 17, phase: 0, replace: 0, remove: 0 });
      continue;
    }
    if (call.phase === 2) {
      call.remove = ret;
      call.phase = 3;
      if (live()) {
        point(i, j);
        asked?.mark(i, j, 'active');
        vars.set('replace', 1 + call.replace).set('delete', 1 + ret).mark('delete', 'compare');
        yield v.frame(18, `Back in ${name(i, j)}: delete costs 1 + ${ret} = ${1 + ret}. Now insert '${y}': ask ${name(i, j - 1)}.`);
      }
      pending.push({ i, j: j - 1, line: 18, phase: 0, replace: 0, remove: 0 });
      continue;
    }
    const best = 1 + Math.min(call.replace, Math.min(call.remove, ret));
    if (live()) {
      point(i, j);
      asked?.mark(i, j, 'found');
      vars.set('replace', 1 + call.replace).set('delete', 1 + call.remove).set('insert', 1 + ret).mark('insert', 'compare');
      yield v.frame(19, `Back in ${name(i, j)}: insert costs 1 + ${ret} = ${1 + ret}. The cheapest of ${1 + call.replace}, ${1 + call.remove} and ${1 + ret} is ${best}. Return it.`);
    }
    stack.pop();
    ret = best;
    pending.pop();
  }

  if (stopped) {
    calls = size[m][n];
    ret = value[m][n];
    if (asked) {
      for (const row of counts) row.fill(0);
      addSubtree(m, n);
    }
  }
  point(0, 0);
  vars.set('calls', big(calls)).mark('calls', 'active');
  const repeated = counts.some((row) => row.some((x) => x > 1));
  yield v.frame(
    3,
    `${stopped ? 'The animation stopped early, but the counters are exact. ' : ''}The answer is ${ret}, after ${big(calls)} call${calls === 1 ? '' : 's'} for only ${((m + 1) * (n + 1)).toLocaleString('en-US')} different (i, j) pairs.${asked && repeated ? ' Red cells ran more than once.' : ''} Every mismatch triples the work: two 500-letter words with no letter in common need about 2.3·10³⁸¹ calls.`,
  );
  return ret;
};

export default trace;
