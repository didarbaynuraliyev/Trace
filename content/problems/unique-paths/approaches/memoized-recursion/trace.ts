import type { Frame, GridHandle, SeqHandle, TraceFn, VarsHandle, Viz } from '@viz';

const FRAME_BUDGET = 1500;
const SUPERSCRIPT = '⁰¹²³⁴⁵⁶⁷⁸⁹';

function big(x: number): string {
  if (x < 1e9) return Math.round(x).toLocaleString('en-US');
  if (!Number.isFinite(x)) return 'more than 10³⁰⁸';
  const exponent = Math.floor(Math.log10(x));
  const mantissa = (x / 10 ** exponent).toFixed(1);
  return `about ${mantissa}·10${String(exponent).split('').map((d) => SUPERSCRIPT[Number(d)]).join('')}`;
}

interface Ctx {
  v: Viz;
  memo: number[][];
  grid: GridHandle;
  vars: VarsHandle;
  stack: SeqHandle;
  total: { calls: number; hits: number };
  live: () => boolean;
}

const name = (r: number, c: number) => `count(${r}, ${c})`;

function* count(ctx: Ctx, r: number, c: number): Generator<Frame, number, void> {
  const { v, memo, grid, vars, stack, live } = ctx;
  ctx.total.calls++;
  vars.set('calls', ctx.total.calls);
  if (r === 0 || c === 0) {
    if (live()) {
      stack.push(name(r, c));
      grid.pointer('cell', r, c).mark(r, c, 'found');
      yield v.frame(9, `${name(r, c)} is on ${r === 0 ? 'row 0' : 'column 0'}: the only route there is a straight line, so return 1 without touching memo.`);
      stack.pop();
    }
    return 1;
  }
  stack.push(name(r, c));
  if (memo[r][c] !== 0) {
    ctx.total.hits++;
    vars.set('memo hits', ctx.total.hits);
    if (live()) {
      grid.pointer('cell', r, c).mark(r, c, 'found');
      vars.mark('memo hits', 'found');
      yield v.frame(14, `${name(r, c)} was solved before: memo[${r}][${c}] = ${memo[r][c]}. Return it at once instead of recounting its routes.`);
    }
    stack.pop();
    return memo[r][c];
  }

  if (live()) {
    grid.pointer('cell', r, c).mark(r, c, 'active').mark(r - 1, c, 'compare');
    yield v.frame(
      11,
      `memo[${r}][${c}] is still 0, so ${name(r, c)} is new. Routes into (${r}, ${c}) end with a move down or a move right. First ask ${name(r - 1, c)}, the cell above.`,
    );
  }
  const above = yield* count(ctx, r - 1, c);
  if (live()) {
    grid.pointer('cell', r, c).mark(r, c, 'active').mark(r, c - 1, 'compare');
    vars.set('above', above).mark('above', 'compare');
    yield v.frame(12, `Back in ${name(r, c)}: ${above} route${above === 1 ? '' : 's'} come${above === 1 ? 's' : ''} from above. Now ask ${name(r, c - 1)}, the cell to the left.`);
  }
  const left = yield* count(ctx, r, c - 1);
  memo[r][c] = (above + left) | 0;
  grid.set(r, c, memo[r][c]).keep(r, c, 'done');
  if (live()) {
    grid.pointer('cell', r, c).mark(r, c, 'active');
    vars.set('above', above).set('left', left).mark('above', 'compare').mark('left', 'compare');
    yield v.frame(12, `memo[${r}][${c}] = ${above} + ${left} = ${memo[r][c]}. Written down, so any later ${name(r, c)} is a single lookup.`);
  }
  stack.pop();
  return memo[r][c];
}

const trace: TraceFn<{ m: number; n: number }> = function* ({ m, n }, v) {
  const memo = Array.from({ length: m }, () => new Array<number>(n).fill(0));
  const grid = v.grid('memo  (0 = not solved yet)', memo, {
    rowLabels: Array.from({ length: m }, (_, r) => `r${r}`),
    colLabels: Array.from({ length: n }, (_, c) => `c${c}`),
  });
  for (let r = 0; r < m; r++) {
    for (let c = 0; c < n; c++) if (r === 0 || c === 0) grid.keep(r, c, 'muted');
  }
  const vars = v.vars();
  const stack = v.stack('call stack');
  let budget = FRAME_BUDGET;
  const live = () => budget-- > 0;
  const ctx: Ctx = { v, memo, grid, vars, stack, total: { calls: 0, hits: 0 }, live };
  vars.set('calls', 0).set('memo hits', 0);
  yield v.frame(
    3,
    'count(r, c) = count(r − 1, c) + count(r, c − 1), but every answer is written into memo. 0 can mean "not solved yet" because every real count is at least 1. Row 0 and column 0 (faded) are answered by the base case and never stored.',
  );

  const answer = yield* count(ctx, m - 1, n - 1);
  grid.pointer('cell', null).keep(m - 1, n - 1, 'found');
  vars.mark('calls', 'active');
  yield v.frame(
    4,
    `${budget < 0 ? 'The animation skipped later calls, which repeat the same pattern. ' : ''}The answer is ${answer}, after ${ctx.total.calls} calls: each of the ${(m - 1) * (n - 1)} inner cells is solved once and asks two questions. Plain recursion needs ${big(plainCalls(m, n))} calls here.`,
  );
  return answer;
};

function plainCalls(m: number, n: number): number {
  const calls = Array.from({ length: m }, () => new Array<number>(n).fill(1));
  for (let r = 1; r < m; r++) {
    for (let c = 1; c < n; c++) calls[r][c] = 1 + calls[r - 1][c] + calls[r][c - 1];
  }
  return calls[m - 1][n - 1];
}

export default trace;
