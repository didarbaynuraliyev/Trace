import type { TraceFn } from '@viz';

const FRAME_BUDGET = 1500;
const SUPERSCRIPT = '⁰¹²³⁴⁵⁶⁷⁸⁹';

function big(x: number): string {
  if (x < 1e9) return Math.round(x).toLocaleString('en-US');
  if (!Number.isFinite(x)) return 'more than 10³⁰⁸';
  const exponent = Math.floor(Math.log10(x));
  const mantissa = (x / 10 ** exponent).toFixed(1);
  return `about ${mantissa}·10${String(exponent).split('').map((d) => SUPERSCRIPT[Number(d)]).join('')}`;
}

interface Call {
  day: number;
  holding: number;
  phase: 0 | 1 | 2;
  wait: number;
}

const name = (day: number, holding: number) => `best(${day}, ${holding})`;
const fmt = (x: number) => (x < 0 ? `−${-x}` : String(x));

function plainCalls(n: number): number {
  const free = new Array<number>(n + 2).fill(1);
  const held = new Array<number>(n + 2).fill(1);
  for (let d = n - 1; d >= 0; d--) {
    held[d] = 1 + held[d + 1] + free[d + 2];
    free[d] = 1 + free[d + 1] + held[d + 1];
  }
  return free[0];
}

const trace: TraceFn<{ prices: number[] }> = function* ({ prices }, v) {
  const n = prices.length;
  const arr = v.array('prices', prices);
  const memo = Array.from({ length: n }, () => [-1, -1]);
  const grid = v.grid('memo[day][holding]  (−1 = not solved yet)', [0, 1].map(() => prices.map(() => -1)), {
    rowLabels: ['holding 0', 'holding 1'],
    colLabels: prices.map((_, d) => `d${d}`),
  });
  const vars = v.vars();
  const stack = v.stack('call stack');
  let budget = FRAME_BUDGET;
  const live = () => budget-- > 0;
  let calls = 0;
  let hits = 0;
  vars.set('calls', 0).set('memo hits', 0);
  yield v.frame(
    5,
    'Same recursion over (day, holding), but every answer is written into memo. It starts at −1 everywhere: a real answer is never negative, because waiting until the end always earns 0.',
  );

  const pending: Call[] = [{ day: 0, holding: 0, phase: 0, wait: 0 }];
  let ret = 0;
  while (pending.length > 0) {
    const call = pending[pending.length - 1];
    const { day, holding } = call;

    if (call.phase === 0) {
      calls++;
      vars.set('calls', calls);
      if (day >= n) {
        if (live()) {
          stack.push(name(day, holding));
          arr.pointer('day', null);
          grid.pointer('state', null);
          yield v.frame(12, `${name(day, holding)}: there are no days left to trade, so no more profit: 0.`);
          stack.pop();
        }
        ret = 0;
        pending.pop();
        continue;
      }
      if (memo[day][holding] !== -1) {
        hits++;
        vars.set('memo hits', hits);
        if (live()) {
          stack.push(name(day, holding));
          arr.pointer('day', day).mark(day, 'active');
          grid.pointer('state', holding, day).mark(holding, day, 'found');
          vars.mark('memo hits', 'found');
          yield v.frame(
            21,
            `${name(day, holding)} was solved before: memo[${day}][${holding}] = ${memo[day][holding]}. Return it at once instead of exploring both options again.`,
          );
          stack.pop();
        }
        ret = memo[day][holding];
        pending.pop();
        continue;
      }
      stack.push(name(day, holding));
      if (live()) {
        arr.pointer('day', day).mark(day, 'active');
        grid.pointer('state', holding, day).mark(holding, day, 'active');
        yield v.frame(
          15,
          `memo[${day}][${holding}] is still −1, so work it out, ${holding === 1 ? 'owning a share' : 'owning nothing'}. First option: do nothing today and ask ${name(day + 1, holding)}.`,
        );
      }
      call.phase = 1;
      pending.push({ day: day + 1, holding, phase: 0, wait: 0 });
      continue;
    }

    const p = prices[day];
    if (call.phase === 1) {
      call.wait = ret;
      if (live()) {
        arr.pointer('day', day).mark(day, 'active');
        grid.pointer('state', holding, day).mark(holding, day, 'active');
        vars.set('wait', ret).mark('wait', 'compare');
        yield v.frame(
          holding === 1 ? 17 : 18,
          holding === 1
            ? `Back in ${name(day, holding)}: waiting gives ${ret}. Second option: sell today for ${p}${day + 1 < n ? `, then sit out day ${day + 1}` : ''}: ask ${name(day + 2, 0)}.`
            : `Back in ${name(day, holding)}: waiting gives ${ret}. Second option: buy today for ${p} and ask ${name(day + 1, 1)}.`,
        );
      }
      call.phase = 2;
      pending.push(holding === 1 ? { day: day + 2, holding: 0, phase: 0, wait: 0 } : { day: day + 1, holding: 1, phase: 0, wait: 0 });
      continue;
    }

    const wait = call.wait;
    const next = ret;
    const act = holding === 1 ? p + next : next - p;
    memo[day][holding] = Math.max(wait, act);
    grid.set(holding, day, memo[day][holding]).keep(holding, day, 'done');
    if (live()) {
      arr.pointer('day', day).mark(day, act > wait ? 'found' : 'muted');
      grid.pointer('state', holding, day).mark(holding, day, 'active');
      vars.set('wait', wait).set('act', fmt(act)).mark('wait', 'compare').mark('act', 'compare');
      yield v.frame(
        19,
        `memo[${day}][${holding}] = max(wait ${wait}, ${holding === 1 ? `sell ${p} + ${next}` : `buy ${next} − ${p}`} = ${fmt(act)}) = ${memo[day][holding]}. Written down, so every later ${name(day, holding)} is a single lookup.`,
      );
    }
    stack.pop();
    ret = memo[day][holding];
    pending.pop();
  }

  arr.pointer('day', null);
  grid.pointer('state', null).keep(0, 0, 'found');
  vars.mark('calls', 'active');
  yield v.frame(
    7,
    `${budget < 0 ? 'The animation skipped later calls, which repeat the same pattern. ' : ''}The answer is ${ret}. Each (day, holding) pair was solved once, so it took ${calls} calls, at most 4n + 1. Plain recursion needs ${big(plainCalls(n))} calls for ${n} days.`,
  );
  return ret;
};

export default trace;
