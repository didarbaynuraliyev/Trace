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
  phase: 0 | 1 | 2;
  viaS1: boolean;
}

const name = (i: number, j: number) => `can(${i}, ${j})`;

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

  const value = Array.from({ length: m + 2 }, () => new Array<boolean>(n + 2).fill(false));
  const size = Array.from({ length: m + 2 }, () => new Array<number>(n + 2).fill(0));
  for (let i = m; i >= 0; i--) {
    for (let j = n; j >= 0; j--) {
      if (i === m && j === n) {
        value[i][j] = true;
        size[i][j] = 1;
        continue;
      }
      const k = i + j;
      let calls = 1;
      let ok = false;
      if (i < m && s1[i] === s3[k]) {
        calls += size[i + 1][j];
        ok = value[i + 1][j];
      }
      if (!ok && j < n && s2[j] === s3[k]) {
        calls += size[i][j + 1];
        ok = value[i][j + 1];
      }
      value[i][j] = ok;
      size[i][j] = calls;
    }
  }

  const children = (i: number, j: number): [number, number][] => {
    if (i === m && j === n) return [];
    const k = i + j;
    const out: [number, number][] = [];
    if (i < m && s1[i] === s3[k]) {
      out.push([i + 1, j]);
      if (value[i + 1][j]) return out;
    }
    if (j < n && s2[j] === s3[k]) out.push([i, j + 1]);
    return out;
  };

  const counts = Array.from({ length: m + 1 }, () => new Array<number>(n + 1).fill(0));
  const asked = (m + 1) * (n + 1) <= GRID_LIMIT
    ? v.grid(
      'times can(i, j) ran  (row i, column j: the next unused letters are s1[i] and s2[j])',
      counts.map((row) => row.map((): string => '')),
      {
        rowLabels: [...s1.split(''), 'end'],
        colLabels: [...s2.split(''), 'end'],
      },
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
    for (let i = i0; i <= m; i++) {
      for (let j = j0; j <= n; j++) {
        if (ways[i][j] === 0) continue;
        counts[i][j] += ways[i][j];
        show(i, j);
        for (const [x, y] of children(i, j)) ways[x][y] += ways[i][j];
      }
    }
  };
  const point = (i: number, j: number) => {
    a.pointer('i', i < m ? i : null);
    b.pointer('j', j < n ? j : null);
    c.pointer('k', i + j < m + n ? i + j : null).range(i + j > 0 ? 0 : null, i + j - 1);
  };

  vars.set('calls', 0);
  yield v.frame(
    6,
    `can(i, j) asks: with i letters of s1 and j letters of s2 already used, exactly i + j letters of s3 are built. Can the rest of s3 be built from the rest of s1 and s2? Try taking the next letter from s1 first, then from s2. Start with ${name(0, 0)}.`,
  );

  const pending: Call[] = [{ i: 0, j: 0, line: 6, phase: 0, viaS1: false }];
  let ret = false;
  let calls = 0;
  let stopped = false;
  while (pending.length > 0) {
    if (budget <= 0) {
      stopped = true;
      break;
    }
    const call = pending[pending.length - 1];
    const { i, j } = call;
    const k = i + j;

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
              : `${name(i, j)} again. It was worked out before (${value[i][j]}), but plain recursion keeps no notes, so all ${big(size[i][j])} calls of its subtree run again.`,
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
      if (i === m && j === n) {
        if (live()) {
          point(i, j);
          asked?.mark(i, j, 'found');
          c.range(0, m + n - 1);
          yield v.frame(11, `${name(i, j)}: every letter of s1 and s2 is used, and all of s3 is built. Return true.`);
        }
        stack.pop();
        ret = true;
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
          asked?.mark(i, j, 'active');
          yield v.frame(14, `${name(i, j)}: s3[${k}] = '${s3[k]}' is next, and s1[${i}] = '${s1[i]}' matches it. Take it from s1 and ask ${name(i + 1, j)}.`);
        }
        pending.push({ i: i + 1, j, line: 14, phase: 0, viaS1: false });
      }
      continue;
    }

    if (call.phase === 1) {
      if (call.viaS1 && ret) {
        if (live()) {
          point(i, j);
          asked?.mark(i, j, 'found');
          yield v.frame(15, `Back in ${name(i, j)}: taking s1[${i}] led to a full interleaving. Return true without trying s2.`);
        }
        stack.pop();
        ret = true;
        pending.pop();
        continue;
      }
      const fromS2 = j < n && s2[j] === s3[k];
      const s1Part = call.viaS1
        ? `Back in ${name(i, j)}: taking s1[${i}] = '${s1[i]}' first failed.`
        : `${name(i, j)}: s3[${k}] = '${s3[k]}' is next, and ${i < m ? `s1[${i}] = '${s1[i]}' doesn't match it` : 's1 is used up'}.`;
      if (fromS2) {
        if (live()) {
          point(i, j);
          if (i < m) a.mark(i, call.viaS1 ? 'bad' : 'compare');
          b.mark(j, 'found');
          c.mark(k, 'active');
          asked?.mark(i, j, 'active');
          yield v.frame(17, `${s1Part} s2[${j}] = '${s2[j]}' matches s3[${k}], so take it from s2 and ask ${name(i, j + 1)}.`);
        }
        call.phase = 2;
        pending.push({ i, j: j + 1, line: 17, phase: 0, viaS1: false });
        continue;
      }
      if (live()) {
        point(i, j);
        if (i < m) a.mark(i, call.viaS1 ? 'bad' : 'compare');
        if (j < n) b.mark(j, 'compare');
        c.mark(k, 'bad');
        asked?.mark(i, j, 'bad');
        yield v.frame(
          17,
          `${s1Part} ${j < n ? `s2[${j}] = '${s2[j]}' doesn't match it either` : 's2 is used up'}, so ${name(i, j)} returns false.`,
        );
      }
      stack.pop();
      ret = false;
      pending.pop();
      continue;
    }

    if (live()) {
      point(i, j);
      asked?.mark(i, j, ret ? 'found' : 'bad');
      yield v.frame(17, `Back in ${name(i, j)}: taking s2[${j}] gave ${ret}, so ${name(i, j)} returns ${ret}.`);
    }
    stack.pop();
    pending.pop();
  }

  if (stopped) {
    calls = size[0][0];
    ret = value[0][0];
    if (asked) {
      for (const row of counts) row.fill(0);
      addSubtree(0, 0);
    }
  }
  a.pointer('i', null);
  b.pointer('j', null);
  c.pointer('k', null).range(null);
  vars.set('calls', big(calls)).mark('calls', 'active');
  const repeated = counts.some((row) => row.some((x) => x > 1));
  yield v.frame(
    6,
    `${stopped ? 'The animation stopped early, but the counters are exact. ' : ''}The answer is ${ret}, after ${big(calls)} call${calls === 1 ? '' : 's'} for at most ${((m + 1) * (n + 1)).toLocaleString('en-US')} different (i, j) pairs.${asked && repeated ? ' Red cells ran more than once.' : ''} ${calls < 1e4 ? 'Cheap here, but with' : 'With'} s1 = s2 = 100 a's and s3 = 199 a's and then a b, every way to split the a's is tried before the b rejects it: about 2.7·10⁵⁹ calls.`,
  );
  return ret;
};

export default trace;
