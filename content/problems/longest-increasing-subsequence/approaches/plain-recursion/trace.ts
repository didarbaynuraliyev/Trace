import type { TraceFn } from '@viz';

const FRAME_BUDGET = 1500;
const GRID_LIMIT = 400;
const PAIR_LIMIT = 2_000_000;
const SUPERSCRIPT = '⁰¹²³⁴⁵⁶⁷⁸⁹';

function big(x: number): string {
  if (x < 1e9) return Math.round(x).toLocaleString('en-US');
  if (!Number.isFinite(x)) return 'more than 10³⁰⁸';
  const exponent = Math.floor(Math.log10(x));
  const mantissa = (x / 10 ** exponent).toFixed(1);
  return `about ${mantissa}·10${String(exponent).split('').map((d) => SUPERSCRIPT[Number(d)]).join('')}`;
}

const power = (x: number) => String(x).split('').map((d) => SUPERSCRIPT[Number(d)]).join('');

function longest(nums: number[]): number {
  const tails: number[] = [];
  for (const x of nums) {
    let lo = 0;
    let hi = tails.length;
    while (lo < hi) {
      const mid = (lo + hi) >>> 1;
      if (tails[mid] < x) lo = mid + 1;
      else hi = mid;
    }
    tails[lo] = x;
  }
  return tails.length;
}

interface Solved {
  value: number;
  calls: number;
  cells: Map<number, number> | null;
}

interface Call {
  i: number;
  prev: number;
  line: number;
  phase: 0 | 1 | 2;
  skip: Solved | null;
}

const name = (i: number, prev: number) => `best(${i}, ${prev})`;

function merge(into: Map<number, number> | null, from: Map<number, number> | null) {
  if (!into || !from) return;
  for (const [key, times] of from) into.set(key, (into.get(key) ?? 0) + times);
}

const trace: TraceFn<{ nums: number[] }> = function* ({ nums }, v) {
  const n = nums.length;
  const width = n + 1;
  const arr = v.array('nums', nums);
  const small = (n + 1) * (n + 1) <= GRID_LIMIT;
  const counts = small ? Array.from({ length: n + 1 }, () => new Array<number>(n + 1).fill(0)) : [];
  const asked =
    small
      ? v.grid(
        'times best(i, prev) ran  (row = prev, the index of the last value taken; column = i)',
        counts.map((row, r) => row.map((x, c): number | string => (r - 1 < c ? x : ''))),
        {
          rowLabels: Array.from({ length: n + 1 }, (_, r) => (r === 0 ? 'prev −1' : `prev ${r - 1}`)),
          colLabels: Array.from({ length: n + 1 }, (_, c) => `i ${c}`),
        },
      )
      : null;
  if (asked) {
    for (let r = 0; r <= n; r++) {
      for (let c = 0; c < r; c++) asked.keep(r, c, 'muted');
    }
  }
  const vars = v.vars();
  const stack = v.stack('call stack');
  let budget = FRAME_BUDGET;
  const live = () => budget-- > 0;
  const solved = new Map<number, Solved>();
  const path: number[] = [];
  let calls = 0;

  const add = (key: number, times: number) => {
    if (!asked) return;
    const r = Math.floor(key / width);
    const c = key % width;
    counts[r][c] += times;
    const now = counts[r][c];
    asked?.set(r, c, now < 1e9 ? now : big(now));
    if (now > 1) asked?.keep(r, c, 'bad');
  };
  const point = (i: number, prev: number) => {
    arr.pointer('i', i < n ? i : null).pointer('prev', prev >= 0 ? prev : null);
  };
  const showPath = () => {
    vars.set('taken', path.length > 0 ? path.map((k) => nums[k]).join(', ') : '—');
  };
  const lastTaken = (prev: number) => (prev === -1 ? 'nothing is taken yet' : `the last value taken is nums[${prev}] = ${nums[prev]}`);

  vars.set('calls', 0).set('taken', '—');
  yield v.frame(
    3,
    'best(i, prev) is the longest increasing run that can still be built from nums[i..], given that nums[prev] was the last value taken (prev = −1: none yet). Every number is either skipped or, if it is larger than nums[prev], taken.',
  );

  const tooMany = ((n + 1) * (n + 2)) / 2 > PAIR_LIMIT;
  const pending: Call[] = [{ i: 0, prev: -1, line: 3, phase: 0, skip: null }];
  let ret: Solved = { value: 0, calls: 0, cells: null };
  let stopped = false;
  while (pending.length > 0) {
    if (tooMany && budget <= 0) {
      stopped = true;
      break;
    }
    const call = pending[pending.length - 1];
    const { i, prev } = call;
    const key = (prev + 1) * width + i;

    if (call.phase === 0) {
      const known = solved.get(key);
      if (known) {
        if (known.cells) for (const [cell, times] of known.cells) add(cell, times);
        calls += known.calls;
        vars.set('calls', big(calls));
        if (live()) {
          point(i, prev);
          if (i < n) arr.mark(i, 'bad');
          asked?.mark(prev + 1, i, 'bad');
          vars.mark('calls', 'bad');
          yield v.frame(
            call.line,
            i === n
              ? `${name(i, prev)} again: no numbers left, so it returns 0 at once, but it is still one more call.`
              : `${name(i, prev)} again. Its answer (${known.value}) was worked out before, but plain recursion keeps no notes, so all ${big(known.calls)} calls of that subtree run again.`,
          );
        }
        ret = known;
        pending.pop();
        continue;
      }
      calls++;
      add(key, 1);
      vars.set('calls', big(calls));
      stack.push(name(i, prev));
      if (i === n) {
        if (live()) {
          point(i, prev);
          asked?.mark(prev + 1, i, 'active');
          yield v.frame(8, `${name(i, prev)}: every number has been decided, so nothing more can be added: 0.`);
        }
        stack.pop();
        ret = { value: 0, calls: 1, cells: asked ? new Map([[key, 1]]) : null };
        solved.set(key, ret);
        pending.pop();
        continue;
      }
      if (live()) {
        point(i, prev);
        arr.mark(i, 'active');
        if (prev >= 0) arr.mark(prev, 'compare');
        asked?.mark(prev + 1, i, 'active');
        yield v.frame(10, `${name(i, prev)}: ${lastTaken(prev)}. First option: skip nums[${i}] = ${nums[i]} and ask ${name(i + 1, prev)}.`);
      }
      call.phase = 1;
      pending.push({ i: i + 1, prev, line: 10, phase: 0, skip: null });
      continue;
    }

    if (call.phase === 1) {
      const skip = ret;
      call.skip = skip;
      if (prev === -1 || nums[prev] < nums[i]) {
        if (live()) {
          point(i, prev);
          arr.mark(i, 'found');
          if (prev >= 0) arr.mark(prev, 'compare');
          asked?.mark(prev + 1, i, 'active');
          vars.set('skip', skip.value).mark('skip', 'compare');
          yield v.frame(
            11,
            `Back in ${name(i, prev)}: skipping gives ${skip.value}. ${prev === -1 ? 'Nothing is taken yet' : `${nums[prev]} < ${nums[i]}`}, so nums[${i}] can also be taken. Ask ${name(i + 1, i)} how much more can follow it.`,
          );
        }
        path.push(i);
        arr.keep(i, 'found');
        showPath();
        call.phase = 2;
        pending.push({ i: i + 1, prev: i, line: 12, phase: 0, skip: null });
        continue;
      }
      if (live()) {
        point(i, prev);
        arr.mark(i, 'bad').mark(prev, 'compare');
        asked?.mark(prev + 1, i, 'found');
        vars.set('skip', skip.value).mark('skip', 'compare');
        yield v.frame(
          14,
          `Back in ${name(i, prev)}: ${nums[prev]} ≥ ${nums[i]}, so nums[${i}] can't follow the last value taken. Only skipping is allowed: return ${skip.value}.`,
        );
      }
      stack.pop();
      const cells = asked ? new Map<number, number>([[key, 1]]) : null;
      merge(cells, skip.cells);
      ret = { value: skip.value, calls: 1 + skip.calls, cells };
      solved.set(key, ret);
      pending.pop();
      continue;
    }

    const skip = call.skip!;
    const take = ret;
    path.pop();
    arr.keep(i, null);
    showPath();
    const value = Math.max(skip.value, 1 + take.value);
    if (live()) {
      point(i, prev);
      arr.mark(i, 1 + take.value > skip.value ? 'found' : 'muted');
      asked?.mark(prev + 1, i, 'found');
      vars.set('skip', skip.value).set('take', 1 + take.value).mark('skip', 'compare').mark('take', 'compare');
      yield v.frame(12, `${name(i, prev)} = max(skip ${skip.value}, take 1 + ${take.value}) = ${value}. Return it.`);
    }
    stack.pop();
    const cells = asked ? new Map<number, number>([[key, 1]]) : null;
    merge(cells, skip.cells);
    merge(cells, take.cells);
    ret = { value, calls: 1 + skip.calls + take.calls, cells };
    solved.set(key, ret);
    pending.pop();
  }

  arr.pointer('i', null).pointer('prev', null);
  vars.mark('calls', 'active');
  if (stopped) {
    const answer = longest(nums);
    yield v.frame(
      3,
      `The animation stops here, after ${big(calls)} calls. With ${n} numbers there are ${big(((n + 1) * (n + 2)) / 2)} different (i, prev) pairs, and the full run makes at least 2${power(answer)} calls, ${big(2 ** answer)}: one leaf for every increasing subsequence of the longest one. The answer, found with patience sorting, is ${answer}.`,
    );
    return answer;
  }
  const pairs = ((n + 1) * (n + 2)) / 2;
  yield v.frame(
    3,
    `${budget < 0 ? 'The animation skipped later calls, which repeat the same pattern. ' : ''}The answer is ${ret.value}, after ${big(calls)} calls, yet there are only ${pairs} different (i, prev) pairs. ${asked ? 'Red cells ran more than once. ' : ''}A sorted array of n numbers needs 2ⁿ⁺¹ − 1 calls, so 10⁵ numbers are hopeless.`,
  );
  return ret.value;
};

export default trace;
