import type { Frame, GridHandle, SeqHandle, TraceFn, Viz } from '@viz';

const LIMIT = 1500;

const DIRECTIONS: [number, number, string][] = [
  [1, 0, 'down'],
  [-1, 0, 'up'],
  [0, 1, 'right'],
  [0, -1, 'left'],
];

interface Ctx {
  v: Viz;
  matrix: number[][];
  memo: number[][];
  next: ([number, number] | null)[][];
  grid: GridHandle;
  memoGrid: GridHandle;
  calls: SeqHandle;
  frames: number;
  labelled: boolean;
}

const at = (r: number, c: number) => `(${r}, ${c})`;

function* show(ctx: Ctx, line: number, note: string | (() => string), label?: string): Generator<Frame, void, void> {
  if (ctx.frames >= LIMIT) return;
  ctx.frames++;
  yield ctx.v.frame(line, typeof note === 'function' ? note() : note, label);
}

function pathFrom(ctx: Ctx, r: number, c: number): [number, number][] {
  const cells: [number, number][] = [[r, c]];
  let step = ctx.next[r][c];
  while (step) {
    cells.push(step);
    step = ctx.next[step[0]][step[1]];
  }
  return cells;
}

function describe(ctx: Ctx, cells: [number, number][]): string {
  const value = ([r, c]: [number, number]) => String(ctx.matrix[r][c]);
  if (cells.length <= 8) return cells.map(value).join(' → ');
  return `${cells.slice(0, 6).map(value).join(' → ')} → … → ${value(cells[cells.length - 1])}`;
}

function inside(ctx: Ctx, r: number, c: number): boolean {
  return r >= 0 && c >= 0 && r < ctx.matrix.length && c < ctx.matrix[0].length;
}

function* longestFrom(ctx: Ctx, r: number, c: number): Generator<Frame, number, void> {
  const { matrix, memo, grid, memoGrid, calls } = ctx;
  const value = matrix[r][c];
  if (memo[r][c] !== 0) {
    grid.mark(r, c, 'compare');
    memoGrid.mark(r, c, 'found');
    const insight: boolean = !ctx.labelled && memo[r][c] >= 2;
    if (insight) ctx.labelled = true;
    const known = () => memo[r][c] === 1
      ? `an earlier search already found that ${value} has no larger neighbour`
      : `the best climb out of ${value} (${describe(ctx, pathFrom(ctx, r, c))}) was found by an earlier search`;
    yield* show(
      ctx,
      19,
      () => `memo[${r}][${c}] is already ${memo[r][c]}: ${known()}, so reuse the number instead of walking it again.`,
      insight ? 'insight' : undefined,
    );
    return memo[r][c];
  }

  calls.push(`longestFrom(${r}, ${c})`);
  grid.pointer('cell', r, c).keep(r, c, 'active');
  const larger = DIRECTIONS.filter(([dr, dc]) => inside(ctx, r + dr, c + dc) && matrix[r + dr][c + dc] > value);
  if (larger.length === 0) {
    memo[r][c] = 1;
    memoGrid.set(r, c, 1).mark(r, c, 'active');
    grid.keep(r, c, 'done');
    yield* show(ctx, 30, `No neighbour of ${value} at ${at(r, c)} is larger, so the path from here is this cell alone: memo = 1.`);
    calls.pop();
    return 1;
  }

  for (const [dr, dc] of larger) grid.mark(r + dr, c + dc, 'compare');
  const options = larger.map(([dr, dc, name]) => `${matrix[r + dr][c + dc]} (${name})`).join(', ');
  const choices = larger.length === 1
    ? `The only larger neighbour is ${options}, so the path can only continue there.`
    : `Larger neighbours: ${options}. Each could be the next step, so try them all.`;
  yield* show(ctx, 21, `longestFrom${at(r, c)} on ${value}: on its own it is a path of 1. ${choices}`);

  let longest = 1;
  for (const [dr, dc, name] of DIRECTIONS) {
    const nr = r + dr;
    const nc = c + dc;
    if (!inside(ctx, nr, nc) || matrix[nr][nc] <= value) continue;
    const sub = yield* longestFrom(ctx, nr, nc);
    const candidate = 1 + sub;
    const before = longest;
    if (candidate > longest) {
      longest = candidate;
      ctx.next[r][c] = [nr, nc];
    }
    grid.pointer('cell', r, c).mark(r, c, 'active').mark(nr, nc, 'compare');
    memoGrid.mark(nr, nc, 'compare');
    yield* show(
      ctx,
      27,
      `Back at ${value}: stepping ${name} to ${matrix[nr][nc]} gives 1 + ${sub} = ${candidate} cells, so longest = max(${before}, ${candidate}) = ${longest}.`,
    );
  }

  memo[r][c] = longest;
  memoGrid.set(r, c, longest).mark(r, c, 'active');
  grid.keep(r, c, 'done');
  yield* show(
    ctx,
    30,
    () => `memo[${r}][${c}] = ${longest}: the longest climb from ${value} is ${describe(ctx, pathFrom(ctx, r, c))}. It doesn't depend on how we got here, so it is final.`,
  );
  calls.pop();
  return longest;
}

const trace: TraceFn<{ matrix: number[][] }> = function* ({ matrix }, v) {
  const rows = matrix.length;
  const cols = matrix[0].length;
  const labels = (k: number) => Array.from({ length: k }, (_, i) => String(i));
  const ctx: Ctx = {
    v,
    matrix,
    memo: matrix.map((row) => row.map(() => 0)),
    next: matrix.map((row) => row.map(() => null)),
    grid: v.grid('matrix', matrix, { rowLabels: labels(rows), colLabels: labels(cols) }),
    memoGrid: v.grid(
      'memo  (cells on the longest path that starts here)',
      matrix.map((row) => row.map(() => '')),
      { rowLabels: labels(rows), colLabels: labels(cols) },
    ),
    calls: v.stack('call stack'),
    frames: 0,
    labelled: false,
  };
  const vars = v.vars();
  vars.set('best', 0);
  yield* show(
    ctx,
    7,
    'memo[r][c] will hold the length of the longest increasing path that starts at (r, c). Blank means not computed yet. Try every cell as a start.',
  );

  let best = 0;
  for (let r = 0; r < rows; r++) {
    for (let c = 0; c < cols; c++) {
      ctx.grid.pointer('start', r, c);
      const known = ctx.memo[r][c] !== 0;
      if (known) ctx.memoGrid.mark(r, c, 'found');
      const length = known ? ctx.memo[r][c] : yield* longestFrom(ctx, r, c);
      ctx.grid.pointer('cell', null);
      const old = best;
      best = Math.max(best, length);
      vars.set('best', best);
      if (best > old) vars.mark('best', 'found');
      const why = known
        ? `${at(r, c)} was already solved inside an earlier search, so longestFrom returns ${length} at once.`
        : `Every climb from ${at(r, c)} is explored: the longest has ${length} cells.`;
      yield* show(ctx, 11, `${why} best = max(${old}, ${length}) = ${best}.`);
    }
  }

  ctx.grid.pointer('start', null);
  let start: [number, number] = [0, 0];
  outer: for (let r = 0; r < rows; r++) {
    for (let c = 0; c < cols; c++) {
      if (ctx.memo[r][c] === best) {
        start = [r, c];
        break outer;
      }
    }
  }
  const path = pathFrom(ctx, start[0], start[1]);
  for (const [r, c] of path) ctx.grid.keep(r, c, 'found');
  const skipped = ctx.frames >= LIMIT ? 'The animation skipped the later steps. ' : '';
  yield v.frame(14, `${skipped}The longest increasing path has ${best} cells: ${describe(ctx, path)}.`);
  return best;
};

export default trace;
