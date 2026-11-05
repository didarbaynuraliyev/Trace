import type { Frame, GridHandle, SeqHandle, TraceFn, VarsHandle, Viz } from '@viz';

const FRAME_BUDGET = 1500;
const CELL_BUDGET = 40_000_000;
const frameBudget = (cells: number) => Math.max(200, Math.min(FRAME_BUDGET, Math.floor(CELL_BUDGET / Math.max(1, cells))));
const DEPTH_LIMIT = 1000;
const TIMES_LIMIT = 100;
const SUPERSCRIPT = '⁰¹²³⁴⁵⁶⁷⁸⁹';

const DIRECTIONS: [number, number, string][] = [
  [1, 0, 'down'],
  [-1, 0, 'up'],
  [0, 1, 'right'],
  [0, -1, 'left'],
];

function big(x: number): string {
  if (!Number.isFinite(x)) return 'more than 10³⁰⁸';
  if (x < 1e9) return Math.round(x).toLocaleString('en-US');
  const exponent = Math.floor(Math.log10(x));
  const mantissa = (x / 10 ** exponent).toFixed(1);
  return `about ${mantissa}·10${String(exponent).split('').map((d) => SUPERSCRIPT[Number(d)]).join('')}`;
}

const at = (r: number, c: number) => `(${r}, ${c})`;
const labels = (k: number) => Array.from({ length: k }, (_, i) => String(i));

interface Ctx {
  v: Viz;
  matrix: number[][];
  rows: number;
  cols: number;
  grid: GridHandle;
  times: GridHandle | null;
  tally: number[][];
  vars: VarsHandle;
  stack: SeqHandle;
  longest: number[][];
  paths: number[][];
  solved: boolean[][];
  total: { calls: number; repeated: number };
  budget: { left: number };
  explained: boolean;
}

function inside(ctx: Ctx, r: number, c: number): boolean {
  return r >= 0 && c >= 0 && r < ctx.rows && c < ctx.cols;
}

function precompute(matrix: number[][]) {
  const rows = matrix.length;
  const cols = matrix[0].length;
  const order: [number, number][] = [];
  for (let r = 0; r < rows; r++) for (let c = 0; c < cols; c++) order.push([r, c]);
  order.sort((a, b) => matrix[b[0]][b[1]] - matrix[a[0]][a[1]]);
  const longest = matrix.map((row) => row.map(() => 1));
  const paths = matrix.map((row) => row.map(() => 1));
  for (const [r, c] of order) {
    for (const [dr, dc] of DIRECTIONS) {
      const nr = r + dr;
      const nc = c + dc;
      if (nr < 0 || nc < 0 || nr >= rows || nc >= cols || matrix[nr][nc] <= matrix[r][c]) continue;
      longest[r][c] = Math.max(longest[r][c], 1 + longest[nr][nc]);
      paths[r][c] += paths[nr][nc];
    }
  }
  const ending = matrix.map((row) => row.map(() => 1));
  for (let k = order.length - 1; k >= 0; k--) {
    const [r, c] = order[k];
    for (const [dr, dc] of DIRECTIONS) {
      const nr = r + dr;
      const nc = c + dc;
      if (nr < 0 || nc < 0 || nr >= rows || nc >= cols || matrix[nr][nc] <= matrix[r][c]) continue;
      ending[nr][nc] += ending[r][c];
    }
  }
  return { longest, paths, ending };
}

function countTimes(ctx: Ctx, r: number, c: number) {
  if (!ctx.times) return;
  const { matrix } = ctx;
  const seen = new Set<number>([r * ctx.cols + c]);
  const cells: [number, number][] = [[r, c]];
  for (let k = 0; k < cells.length; k++) {
    const [a, b] = cells[k];
    for (const [dr, dc] of DIRECTIONS) {
      const nr = a + dr;
      const nc = b + dc;
      if (!inside(ctx, nr, nc) || matrix[nr][nc] <= matrix[a][b] || seen.has(nr * ctx.cols + nc)) continue;
      seen.add(nr * ctx.cols + nc);
      cells.push([nr, nc]);
    }
  }
  cells.sort((x, y) => matrix[x[0]][x[1]] - matrix[y[0]][y[1]]);
  const count = new Map<number, number>([[r * ctx.cols + c, 1]]);
  for (const [a, b] of cells) {
    const here = count.get(a * ctx.cols + b) ?? 0;
    for (const [dr, dc] of DIRECTIONS) {
      const nr = a + dr;
      const nc = b + dc;
      if (!inside(ctx, nr, nc) || matrix[nr][nc] <= matrix[a][b]) continue;
      const key = nr * ctx.cols + nc;
      count.set(key, (count.get(key) ?? 0) + here);
    }
  }
  for (const [key, times] of count) bump(ctx, Math.floor(key / ctx.cols), key % ctx.cols, times);
}

function bump(ctx: Ctx, r: number, c: number, times: number) {
  if (!ctx.times) return;
  ctx.tally[r][c] += times;
  ctx.times.set(r, c, ctx.tally[r][c]);
  if (ctx.tally[r][c] > 1) ctx.times.keep(r, c, 'bad');
}

function live(ctx: Ctx): boolean {
  return ctx.budget.left-- > 0;
}

function* longestFrom(ctx: Ctx, r: number, c: number, from: number): Generator<Frame, number, void> {
  const { v, matrix, grid, times, vars, stack, total } = ctx;
  const value = matrix[r][c];
  if (stack.length >= DEPTH_LIMIT) ctx.budget.left = -1;
  if (ctx.budget.left <= 0) {
    total.calls += ctx.paths[r][c];
    return ctx.longest[r][c];
  }
  if (ctx.solved[r][c]) {
    const size = ctx.paths[r][c];
    total.calls += size;
    total.repeated += size;
    countTimes(ctx, r, c);
    vars.set('calls', big(total.calls)).set('repeated calls', big(total.repeated));
    if (live(ctx)) {
      grid.mark(r, c, 'bad');
      times?.mark(r, c, 'bad');
      vars.mark('repeated calls', 'bad');
      yield v.frame(
        from,
        size === 1
          ? `longestFrom${at(r, c)} again. ${value} has no larger neighbour, so it returns 1 at once, but it is still one more call.`
          : `longestFrom${at(r, c)} again. Its answer (${ctx.longest[r][c]}) was worked out before, but nothing remembers it, so its whole subtree of ${big(size)} calls runs again.`,
      );
    }
    return ctx.longest[r][c];
  }

  total.calls++;
  bump(ctx, r, c, 1);
  stack.push(`longestFrom${at(r, c)}`);
  vars.set('calls', big(total.calls));
  const larger = DIRECTIONS.filter(([dr, dc]) => inside(ctx, r + dr, c + dc) && matrix[r + dr][c + dc] > value);
  if (live(ctx)) {
    grid.pointer('cell', r, c).mark(r, c, 'active');
    times?.mark(r, c, 'active');
    for (const [dr, dc] of larger) grid.mark(r + dr, c + dc, 'compare');
    const options = larger.map(([dr, dc, name]) => `${matrix[r + dr][c + dc]} (${name})`).join(', ');
    yield v.frame(
      larger.length === 0 ? 24 : 15,
      larger.length === 0
        ? `longestFrom${at(r, c)} on ${value}: no neighbour is larger, so the climb is this cell alone. Return 1.`
        : `longestFrom${at(r, c)} on ${value}: on its own it is a path of 1. Larger neighbours: ${options}. Try each one.`,
    );
  }

  let longest = 1;
  for (const [dr, dc, name] of DIRECTIONS) {
    const nr = r + dr;
    const nc = c + dc;
    if (!inside(ctx, nr, nc) || matrix[nr][nc] <= value) continue;
    const sub = yield* longestFrom(ctx, nr, nc, 21);
    const before = longest;
    longest = Math.max(longest, 1 + sub);
    if (live(ctx)) {
      grid.pointer('cell', r, c).mark(r, c, 'active').mark(nr, nc, 'compare');
      times?.mark(r, c, 'active');
      yield v.frame(21, `Back at ${value}: stepping ${name} to ${matrix[nr][nc]} gives 1 + ${sub} = ${1 + sub} cells, so longest = max(${before}, ${1 + sub}) = ${longest}.`);
    }
  }

  ctx.solved[r][c] = true;
  if (larger.length > 0 && live(ctx)) {
    grid.pointer('cell', r, c).mark(r, c, 'found');
    const forget = ctx.explained ? ', and the number is forgotten' : `. Nothing writes it down, so the next search that reaches ${value} starts from scratch`;
    ctx.explained = true;
    yield v.frame(24, `longestFrom${at(r, c)} returns ${longest}${forget}.`);
  }
  stack.pop();
  return longest;
}

const trace: TraceFn<{ matrix: number[][] }> = function* ({ matrix }, v) {
  const rows = matrix.length;
  const cols = matrix[0].length;
  const small = rows * cols <= TIMES_LIMIT;
  const grid = v.grid('matrix', matrix, { rowLabels: labels(rows), colLabels: labels(cols) });
  const times = small
    ? v.grid('times longestFrom(r, c) ran', matrix.map((row) => row.map(() => 0)), { rowLabels: labels(rows), colLabels: labels(cols) })
    : null;
  const vars = v.vars();
  const stack = v.stack('call stack');
  const { longest, paths, ending } = precompute(matrix);
  const ctx: Ctx = {
    v,
    matrix,
    rows,
    cols,
    grid,
    times,
    tally: matrix.map((row) => row.map(() => 0)),
    vars,
    stack,
    longest,
    paths,
    solved: matrix.map((row) => row.map(() => false)),
    total: { calls: 0, repeated: 0 },
    budget: { left: frameBudget((small ? 2 : 1) * rows * cols) },
    explained: false,
  };
  vars.set('best', 0).set('calls', 0).set('repeated calls', 0);
  yield v.frame(
    5,
    'The same DFS as the best approach, but with no memo: every cell starts a fresh search, and every search re-explores whatever it reaches.',
  );

  let best = 0;
  for (let r = 0; r < rows; r++) {
    for (let c = 0; c < cols; c++) {
      const length = yield* longestFrom(ctx, r, c, 8);
      const old = best;
      best = Math.max(best, length);
      vars.set('best', best);
      if (!live(ctx)) continue;
      grid.pointer('cell', null).pointer('start', r, c);
      if (best > old) vars.mark('best', 'found');
      yield v.frame(8, `The longest climb from ${at(r, c)} has ${length} cell${length === 1 ? '' : 's'}: best = max(${old}, ${length}) = ${best}.`);
    }
  }

  const skipped = ctx.budget.left <= 0;
  let calls = 0;
  for (let r = 0; r < rows; r++) {
    for (let c = 0; c < cols; c++) {
      calls += ending[r][c];
      if (times) {
        times.set(r, c, ending[r][c]);
        times.keep(r, c, ending[r][c] > 1 ? 'bad' : null);
      }
    }
  }
  const repeated = calls - rows * cols;
  grid.pointer('cell', null).pointer('start', null);
  vars.set('calls', big(calls)).set('repeated calls', big(repeated)).mark('calls', 'active');
  yield v.frame(
    11,
    `${skipped ? 'The animation skipped the later calls, but the counters are exact. ' : ''}The answer is ${best}, after ${big(calls)} call${calls === 1 ? '' : 's'} for ${rows * cols} cell${rows * cols === 1 ? '' : 's'}${repeated > 0 ? `: ${big(repeated)} of them redo a cell that was already worked out` : ''}. Each call is one increasing path, and a 200 × 200 snake of values has more than 10³⁰⁸ of them. The memo asks each cell once.`,
  );
  return best;
};

export default trace;
