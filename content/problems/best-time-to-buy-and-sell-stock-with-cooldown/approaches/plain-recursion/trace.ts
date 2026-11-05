import type { TraceFn } from '@viz';

const FRAME_BUDGET = 1500;
const GRID_LIMIT = 120;
const SUPERSCRIPT = '⁰¹²³⁴⁵⁶⁷⁸⁹';

function big(x: number): string {
  if (x < 1e9) return Math.round(x).toLocaleString('en-US');
  if (!Number.isFinite(x)) return 'more than 10³⁰⁸';
  const exponent = Math.floor(Math.log10(x));
  const mantissa = (x / 10 ** exponent).toFixed(1);
  return `about ${mantissa}·10${String(exponent).split('').map((d) => SUPERSCRIPT[Number(d)]).join('')}`;
}

interface Solved {
  value: number;
  calls: number;
  cells: Map<number, number> | null;
}

interface Call {
  day: number;
  holding: number;
  line: number;
  phase: 0 | 1 | 2;
  wait: Solved | null;
}

const name = (day: number, holding: number) => `best(${day}, ${holding})`;
const fmt = (x: number) => (x < 0 ? `−${-x}` : String(x));
const owning = (holding: number) => (holding === 1 ? 'owning a share' : 'owning nothing');

function merge(into: Map<number, number> | null, from: Map<number, number> | null) {
  if (!into || !from) return;
  for (const [key, times] of from) into.set(key, (into.get(key) ?? 0) + times);
}

const trace: TraceFn<{ prices: number[] }> = function* ({ prices }, v) {
  const n = prices.length;
  const width = n + 2;
  const arr = v.array('prices', prices);
  const counts = [0, 1].map(() => new Array<number>(width).fill(0));
  const asked =
    2 * width <= GRID_LIMIT
      ? v.grid('times best(day, holding) ran', counts, {
        rowLabels: ['holding 0', 'holding 1'],
        colLabels: Array.from({ length: width }, (_, d) => `d${d}`),
      })
      : null;
  const vars = v.vars();
  const stack = v.stack('call stack');
  let budget = FRAME_BUDGET;
  const live = () => budget-- > 0;
  const solved = new Map<number, Solved>();
  let calls = 0;

  const add = (key: number, times: number) => {
    if (!asked) return;
    const holding = Math.floor(key / width);
    const day = key % width;
    counts[holding][day] += times;
    const now = counts[holding][day];
    asked.set(holding, day, now < 1e9 ? now : big(now));
    if (now > 1) asked.keep(holding, day, 'bad');
  };

  vars.set('calls', 0);
  yield v.frame(
    3,
    'best(day, holding) is the most profit still to make from that day on; holding = 1 means you own a share. Each day you either wait, or act: buy when holding = 0, sell when holding = 1, skipping the next day after a sale.',
  );

  const pending: Call[] = [{ day: 0, holding: 0, line: 3, phase: 0, wait: null }];
  let ret: Solved = { value: 0, calls: 0, cells: null };
  while (pending.length > 0) {
    const call = pending[pending.length - 1];
    const { day, holding } = call;
    const key = holding * width + day;

    if (call.phase === 0) {
      const known = solved.get(key);
      if (known) {
        if (known.cells) for (const [cell, times] of known.cells) add(cell, times);
        calls += known.calls;
        vars.set('calls', big(calls));
        if (live()) {
          arr.pointer('day', day < n ? day : null);
          if (day < n) arr.mark(day, 'bad');
          asked?.mark(holding, day, 'bad');
          vars.mark('calls', 'bad');
          yield v.frame(
            call.line,
            day >= n
              ? `${name(day, holding)} again: past the last day, so it returns 0 at once, but it is still one more call.`
              : `${name(day, holding)} again. Its answer (${known.value}) was worked out before, but plain recursion keeps no notes, so all ${big(known.calls)} calls of that subtree run again.`,
          );
        }
        ret = known;
        pending.pop();
        continue;
      }
      calls++;
      add(key, 1);
      vars.set('calls', big(calls));
      stack.push(name(day, holding));
      if (day >= n) {
        if (live()) {
          arr.pointer('day', null);
          asked?.mark(holding, day, 'active');
          yield v.frame(8, `${name(day, holding)}: there are no days left to trade, so no more profit: 0.`);
        }
        stack.pop();
        ret = { value: 0, calls: 1, cells: asked ? new Map([[key, 1]]) : null };
        solved.set(key, ret);
        pending.pop();
        continue;
      }
      if (live()) {
        arr.pointer('day', day).mark(day, 'active');
        asked?.mark(holding, day, 'active');
        yield v.frame(
          10,
          `${name(day, holding)}: the most profit still to make from day ${day} on, ${owning(holding)}. First option: do nothing today and ask ${name(day + 1, holding)}.`,
        );
      }
      call.phase = 1;
      pending.push({ day: day + 1, holding, line: 10, phase: 0, wait: null });
      continue;
    }

    const p = prices[day];
    if (call.phase === 1) {
      const wait = ret;
      call.wait = wait;
      if (live()) {
        arr.pointer('day', day).mark(day, 'active');
        asked?.mark(holding, day, 'active');
        vars.set('wait', wait.value).mark('wait', 'compare');
        yield v.frame(
          holding === 1 ? 12 : 13,
          holding === 1
            ? `Back in ${name(day, holding)}: waiting gives ${wait.value}. Second option: sell today for ${p}. ${day + 1 < n ? `Day ${day + 1} is then the cooldown, so ask` : 'No days are left after it, but the call still jumps two days:'} ${name(day + 2, 0)}.`
            : `Back in ${name(day, holding)}: waiting gives ${wait.value}. Second option: buy today for ${p} and ask ${name(day + 1, 1)}.`,
        );
      }
      call.phase = 2;
      pending.push(
        holding === 1
          ? { day: day + 2, holding: 0, line: 12, phase: 0, wait: null }
          : { day: day + 1, holding: 1, line: 13, phase: 0, wait: null },
      );
      continue;
    }

    const wait = call.wait!;
    const next = ret;
    const act = holding === 1 ? p + next.value : next.value - p;
    const value = Math.max(wait.value, act);
    if (live()) {
      arr.pointer('day', day).mark(day, act > wait.value ? 'found' : 'muted');
      asked?.mark(holding, day, 'found');
      vars.set('wait', wait.value).set('act', fmt(act)).mark('wait', 'compare').mark('act', 'compare');
      yield v.frame(
        14,
        holding === 1
          ? `${name(day, holding)} = max(wait ${wait.value}, sell ${p} + ${next.value} = ${fmt(act)}) = ${value}. Return it.`
          : `${name(day, holding)} = max(wait ${wait.value}, buy ${next.value} − ${p} = ${fmt(act)}) = ${value}. Return it.`,
      );
    }
    stack.pop();
    const cells = asked ? new Map<number, number>([[key, 1]]) : null;
    merge(cells, wait.cells);
    merge(cells, next.cells);
    ret = { value, calls: 1 + wait.calls + next.calls, cells };
    solved.set(key, ret);
    pending.pop();
  }

  arr.pointer('day', null);
  vars.mark('calls', 'active');
  yield v.frame(
    3,
    `${budget < 0 ? 'The animation skipped later calls, which repeat the same pattern. ' : ''}The answer is ${ret.value}, after ${big(calls)} calls for at most ${2 * n + 3} different (day, holding) pairs${asked ? ' (red ones ran more than once)' : ''}. Each extra day multiplies the calls by about 1.75: 40 days need about 1.5·10¹⁰, and 5000 days about 10¹²²¹.`,
  );
  return ret.value;
};

export default trace;
