import type { Frame, GridHandle, SeqHandle, TraceFn, VarsHandle, Viz } from '@viz';

const FRAME_BUDGET = 1500;
const GRID_LIMIT = 400;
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

interface Ctx {
  v: Viz;
  n: number;
  asked: GridHandle | null;
  counts: number[][];
  vars: VarsHandle;
  stack: SeqHandle;
  solved: Map<number, Solved>;
  total: { calls: number };
  live: () => boolean;
}

const name = (r: number, c: number) => `count(${r}, ${c})`;

function add(ctx: Ctx, key: number, times: number) {
  const r = Math.floor(key / ctx.n);
  const c = key % ctx.n;
  ctx.counts[r][c] += times;
  const now = ctx.counts[r][c];
  ctx.asked?.set(r, c, now < 1e9 ? now : big(now));
  if (now > 1) ctx.asked?.keep(r, c, 'bad');
}

function merge(into: Map<number, number> | null, from: Map<number, number> | null) {
  if (!into || !from) return;
  for (const [key, times] of from) into.set(key, (into.get(key) ?? 0) + times);
}

function* count(ctx: Ctx, r: number, c: number, line: number): Generator<Frame, Solved, void> {
  const { v, asked, vars, stack, live } = ctx;
  const key = r * ctx.n + c;
  const known = ctx.solved.get(key);
  if (known && r > 0 && c > 0) {
    if (known.cells) for (const [cell, times] of known.cells) add(ctx, cell, times);
    ctx.total.calls += known.calls;
    vars.set('calls', big(ctx.total.calls));
    if (live()) {
      asked?.pointer('cell', r, c).mark(r, c, 'bad');
      vars.mark('calls', 'bad');
      yield v.frame(
        line,
        `${name(r, c)} again. Its answer (${known.value}) was counted before, but plain recursion keeps no notes, so all ${big(known.calls)} calls of that subtree run again.`,
      );
    }
    return known;
  }

  ctx.total.calls++;
  add(ctx, key, 1);
  vars.set('calls', big(ctx.total.calls));
  stack.push(name(r, c));
  if (r === 0 || c === 0) {
    if (live()) {
      asked?.pointer('cell', r, c).mark(r, c, 'found');
      yield v.frame(8, `${name(r, c)} is on ${r === 0 ? 'row 0' : 'column 0'}: the only route there is a straight line, so return 1.`);
    }
    stack.pop();
    const base = { value: 1, calls: 1, cells: asked ? new Map([[key, 1]]) : null };
    ctx.solved.set(key, base);
    return base;
  }

  if (live()) {
    asked?.pointer('cell', r, c).mark(r, c, 'active').mark(r - 1, c, 'compare');
    yield v.frame(
      10,
      `${name(r, c)}: routes into (${r}, ${c}) end with a move down or a move right. First ask ${name(r - 1, c)}, the cell above.`,
    );
  }
  const above = yield* count(ctx, r - 1, c, 10);
  if (live()) {
    asked?.pointer('cell', r, c).mark(r, c, 'active').mark(r, c - 1, 'compare');
    vars.set('above', above.value).mark('above', 'compare');
    yield v.frame(10, `Back in ${name(r, c)}: ${above.value} from above. Now ask ${name(r, c - 1)}, the cell to the left.`);
  }
  const left = yield* count(ctx, r, c - 1, 10);
  const value = (above.value + left.value) | 0;
  if (live()) {
    asked?.pointer('cell', r, c).mark(r, c, 'found');
    vars.set('above', above.value).set('left', left.value).mark('above', 'compare').mark('left', 'compare');
    yield v.frame(10, `${name(r, c)} = ${above.value} + ${left.value} = ${value}. Return it to the caller, and forget it.`);
  }
  stack.pop();
  const cells = asked ? new Map<number, number>([[key, 1]]) : null;
  merge(cells, above.cells);
  merge(cells, left.cells);
  const result = { value, calls: 1 + above.calls + left.calls, cells };
  ctx.solved.set(key, result);
  return result;
}

const trace: TraceFn<{ m: number; n: number }> = function* ({ m, n }, v) {
  const counts = Array.from({ length: m }, () => new Array<number>(n).fill(0));
  const asked = m * n <= GRID_LIMIT
    ? v.grid('times count(r, c) ran', counts, {
      rowLabels: Array.from({ length: m }, (_, r) => `r${r}`),
      colLabels: Array.from({ length: n }, (_, c) => `c${c}`),
    })
    : null;
  const vars = v.vars();
  const stack = v.stack('call stack');
  let budget = FRAME_BUDGET;
  const live = () => budget-- > 0;
  const ctx: Ctx = { v, n, asked, counts, vars, stack, solved: new Map(), total: { calls: 0 }, live };
  vars.set('calls', 0);
  yield v.frame(
    3,
    `count(r, c) is the number of routes from the start to (r, c): the routes from above plus the routes from the left. Start at the goal, ${name(m - 1, n - 1)}.`,
  );

  const answer = yield* count(ctx, m - 1, n - 1, 3);
  asked?.pointer('cell', null);
  vars.mark('calls', 'active');
  yield v.frame(
    3,
    `${budget < 0 ? 'The animation skipped later calls, which repeat the same pattern. ' : ''}The answer is ${answer.value}, after ${big(ctx.total.calls)} calls for only ${m * n} different cells${asked ? ' (red ones ran more than once)' : ''}. Every route ends in its own base-case call, so the calls always come to 2 × answer − 1: about 2.3·10⁹ for the 17 × 18 stress board.`,
  );
  return answer.value;
};

export default trace;
