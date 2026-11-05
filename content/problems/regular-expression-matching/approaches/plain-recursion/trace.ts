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
}

const name = (i: number, j: number) => `matches(${i}, ${j})`;

const trace: TraceFn<{ s: string; p: string }> = function* ({ s, p }, v) {
  const m = s.length;
  const n = p.length;
  const sArr = v.array('s', s.split(''), { style: 'chars' });
  const pArr = v.array('p', p.split(''), { style: 'chars' });
  const fits = (i: number, j: number) => i < m && (p[j] === '.' || p[j] === s[i]);
  const starred = (j: number) => j + 1 < n && p[j + 1] === '*';

  const value = Array.from({ length: m + 2 }, () => new Array<boolean>(n + 2).fill(false));
  const size = Array.from({ length: m + 2 }, () => new Array<number>(n + 2).fill(0));
  for (let i = m; i >= 0; i--) {
    for (let j = n; j >= 0; j--) {
      if (j === n) {
        value[i][j] = i === m;
        size[i][j] = 1;
      } else if (p[j] === '*') {
        continue;
      } else if (starred(j)) {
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
  const children = (i: number, j: number): [number, number][] => {
    if (j === n) return [];
    if (starred(j)) {
      const out: [number, number][] = [[i, j + 2]];
      if (!value[i][j + 2] && fits(i, j)) out.push([i + 1, j]);
      return out;
    }
    return fits(i, j) ? [[i + 1, j + 1]] : [];
  };

  const counts = Array.from({ length: m + 1 }, () => new Array<number>(n + 1).fill(0));
  const asked = (m + 1) * (n + 1) <= GRID_LIMIT
    ? v.grid(
      'times matches(i, j) ran  (row i: s from s[i] on, column j: p from p[j] on)',
      counts.map((row) => row.map((): string => '')),
      { rowLabels: [...s.split(''), 'end'], colLabels: [...p.split(''), 'end'] },
    )
    : null;
  if (asked) {
    for (let j = 0; j < n; j++) {
      if (p[j] !== '*') continue;
      for (let i = 0; i <= m; i++) asked.keep(i, j, 'muted');
    }
  }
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
      for (let j = 0; j <= n; j++) {
        if (ways[i][j] === 0) continue;
        counts[i][j] += ways[i][j];
        show(i, j);
        for (const [x, y] of children(i, j)) ways[x][y] += ways[i][j];
      }
    }
  };
  const point = (i: number, j: number) => {
    sArr.pointer('i', i < m ? i : null).range(i > 0 ? 0 : null, i - 1);
    pArr.pointer('j', j < n ? j : null);
  };
  const letter = (i: number) => (i < m ? `'${s[i]}'` : 'nothing (s is used up)');

  vars.set('calls', 0);
  yield v.frame(
    3,
    `matches(i, j) asks: does s from index i on match p from index j on? Read the pattern from the front. A starred piece "x*" is a choice: skip it, or let it take one letter and stay. Start with ${name(0, 0)}.`,
  );

  const pending: Call[] = [{ i: 0, j: 0, line: 3, phase: 0 }];
  let ret = false;
  let calls = 0;
  let stopped = false;
  let explainedStar = false;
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
              : `${name(i, j)} again. It was worked out before (${value[i][j]}), but backtracking keeps no notes, so all ${big(size[i][j])} calls of its subtree run again.`,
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
      if (j === n) {
        ret = i === m;
        if (live()) {
          point(i, j);
          asked?.mark(i, j, ret ? 'found' : 'bad');
          yield v.frame(
            8,
            ret
              ? `${name(i, j)}: the pattern is used up and so is s. Return true.`
              : `${name(i, j)}: the pattern is used up, but ${m - i} letter${m - i === 1 ? '' : 's'} of s ${m - i === 1 ? 'is' : 'are'} left. Return false.`,
          );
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
          asked?.mark(i, j, 'active');
          yield v.frame(
            12,
            explainedStar
              ? `${name(i, j)}: "${p[j]}*" again. Zero copies first: ask ${name(i, j + 2)}.`
              : `${name(i, j)}: p[${j}] is "${p[j]}*". Try zero copies first: skip it and ask ${name(i, j + 2)}. ${i < m ? `Only if that fails, let it take '${s[i]}'.` : 's is used up, so that is the only option.'}`,
          );
          explainedStar = true;
        }
        pending.push({ i, j: j + 2, line: 12, phase: 0 });
        continue;
      }
      if (fits(i, j)) {
        call.phase = 2;
        if (live()) {
          point(i, j);
          sArr.mark(i, 'found');
          pArr.mark(j, 'found');
          asked?.mark(i, j, 'active');
          yield v.frame(14, `${name(i, j)}: ${letter(i)} fits '${p[j]}'${p[j] === '.' ? ' (a dot fits any letter)' : ''}, so both move on: ask ${name(i + 1, j + 1)}.`);
        }
        pending.push({ i: i + 1, j: j + 1, line: 14, phase: 0 });
        continue;
      }
      ret = false;
      if (live()) {
        point(i, j);
        if (i < m) sArr.mark(i, 'bad');
        pArr.mark(j, 'bad');
        asked?.mark(i, j, 'bad');
        yield v.frame(14, `${name(i, j)}: '${p[j]}' needs one letter, ${i < m ? `and '${s[i]}' doesn't fit` : 'but s is used up'}. Return false.`);
      }
      stack.pop();
      pending.pop();
      continue;
    }

    if (call.phase === 1) {
      if (ret) {
        if (live()) {
          point(i, j);
          asked?.mark(i, j, 'found');
          yield v.frame(12, `Back in ${name(i, j)}: zero copies of "${p[j]}*" worked. Return true.`);
        }
        stack.pop();
        pending.pop();
        continue;
      }
      if (fits(i, j)) {
        call.phase = 2;
        if (live()) {
          point(i, j);
          sArr.mark(i, 'found');
          pArr.mark(j, 'active').mark(j + 1, 'active');
          asked?.mark(i, j, 'active');
          yield v.frame(12, `Back in ${name(i, j)}: zero copies failed. ${letter(i)} fits '${p[j]}', so let "${p[j]}*" take it and stay on the star: ask ${name(i + 1, j)}.`);
        }
        pending.push({ i: i + 1, j, line: 12, phase: 0 });
        continue;
      }
      if (live()) {
        point(i, j);
        if (i < m) sArr.mark(i, 'bad');
        asked?.mark(i, j, 'bad');
        yield v.frame(12, `Back in ${name(i, j)}: zero copies failed, and "${p[j]}*" can't take ${i < m ? `'${s[i]}'` : 'a letter, s is used up'}. Return false.`);
      }
      stack.pop();
      pending.pop();
      continue;
    }

    if (live()) {
      point(i, j);
      asked?.mark(i, j, ret ? 'found' : 'bad');
      yield v.frame(starred(j) ? 12 : 14, `Back in ${name(i, j)}: that gave ${ret}, so ${name(i, j)} returns ${ret}.`);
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
  sArr.pointer('i', null).range(null);
  pArr.pointer('j', null);
  vars.set('calls', big(calls)).mark('calls', 'active');
  const repeated = counts.some((row) => row.some((x) => x > 1));
  yield v.frame(
    3,
    `${stopped ? 'The animation stopped early, but the counters are exact. ' : ''}The answer is ${ret}, after ${big(calls)} call${calls === 1 ? '' : 's'} for at most ${((m + 1) * (n + 1)).toLocaleString('en-US')} different (i, j) pairs.${asked && repeated ? ' Red cells ran more than once.' : ''} ${calls < 1e4 ? 'Cheap here, but on' : 'On'} 1000 a's against "a*" thirty times and a final b, it tries every way to share the a's among the stars before the b fails: about 1.2·10⁵⁸ calls.`,
  );
  return ret;
};

export default trace;
