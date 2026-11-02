import type { Frame, TraceFn, Viz } from '@viz';

const LIMIT = 1500;

function* capped<R>(steps: Generator<Frame, R, void>): Generator<Frame, R, void> {
  let shown = 0;
  let last: Frame | null = null;
  for (;;) {
    const step = steps.next();
    if (step.done) {
      if (last) yield last;
      return step.value;
    }
    if (shown < LIMIT) {
      shown++;
      yield step.value;
    } else {
      last = step.value;
    }
  }
}

interface Context {
  text1: string;
  text2: string;
  v: Viz;
  a: ReturnType<Viz['array']>;
  b: ReturnType<Viz['array']>;
  table: ReturnType<Viz['grid']>;
  memo: number[][];
  vars: ReturnType<Viz['vars']>;
  stack: ReturnType<Viz['stack']>;
  total: { calls: number; hits: number; depth: number };
  explained: { hit: boolean };
}

const name = (i: number, j: number) => `lcs(${i}, ${j})`;

function point(ctx: Context, i: number, j: number) {
  ctx.a.pointer('i', i > 0 ? i - 1 : null);
  ctx.b.pointer('j', j > 0 ? j - 1 : null);
}

function* lcs(ctx: Context, i: number, j: number): Generator<Frame, number, void> {
  const { text1, text2, v, a, b, table, memo, vars, stack } = ctx;
  ctx.total.calls++;
  vars.set('calls', ctx.total.calls);
  stack.push(name(i, j));
  ctx.total.depth = Math.max(ctx.total.depth, stack.length);
  point(ctx, i, j);
  if (i === 0 || j === 0) {
    yield v.frame(12, `${name(i, j)}: ${i === 0 ? 'text1' : 'text2'} has no letters left, so the answer is 0. Base cases are never stored.`);
    stack.pop();
    return 0;
  }
  if (memo[i][j] !== -1) {
    ctx.total.hits++;
    table.mark(i, j, 'found');
    vars.set('memo hits', ctx.total.hits).mark('memo hits', 'found');
    yield v.frame(
      15,
      ctx.explained.hit
        ? `${name(i, j)} is already in the memo: ${memo[i][j]}.`
        : `${name(i, j)} was solved earlier along another branch: memo[${i}][${j}] = ${memo[i][j]}. Return it at once; plain recursion would redo that whole subtree here.`,
    );
    ctx.explained.hit = true;
    stack.pop();
    return memo[i][j];
  }

  const x = text1[i - 1];
  const y = text2[j - 1];
  if (x === y) {
    a.mark(i - 1, 'found');
    b.mark(j - 1, 'found');
    table.mark(i, j, 'active');
    yield v.frame(18, `${name(i, j)}: not in the memo yet. Both prefixes end in '${x}', so pair them and ask ${name(i - 1, j - 1)}.`);
    const inner = yield* lcs(ctx, i - 1, j - 1);
    memo[i][j] = inner + 1;
  } else {
    a.mark(i - 1, 'active');
    b.mark(j - 1, 'active');
    table.mark(i, j, 'active');
    yield v.frame(20, `${name(i, j)}: not in the memo yet. '${x}' ≠ '${y}', so first try dropping '${x}': ask ${name(i - 1, j)}.`);
    const dropX = yield* lcs(ctx, i - 1, j);
    point(ctx, i, j);
    table.mark(i, j, 'active');
    if (i - 1 > 0) table.mark(i - 1, j, 'compare');
    yield v.frame(20, `Back in ${name(i, j)}: dropping '${x}' gives ${dropX}. Now try dropping '${y}': ask ${name(i, j - 1)}.`);
    const dropY = yield* lcs(ctx, i, j - 1);
    memo[i][j] = Math.max(dropX, dropY);
  }
  point(ctx, i, j);
  table.set(i, j, memo[i][j]).keep(i, j, 'done').mark(i, j, 'active');
  yield v.frame(
    22,
    `memo[${i}][${j}] = ${memo[i][j]}. Stored, so every later ${name(i, j)} is a single lookup. Return it.`,
  );
  stack.pop();
  return memo[i][j];
}

function* run({ text1, text2 }: { text1: string; text2: string }, v: Viz): Generator<Frame, number, void> {
  const m = text1.length;
  const n = text2.length;
  const a = v.array('text1', text1.split(''), { style: 'chars' });
  const b = v.array('text2', text2.split(''), { style: 'chars' });
  const memo = Array.from({ length: m + 1 }, () => new Array<number>(n + 1).fill(-1));
  const table = v.grid(
    'memo  (lcs of the first i letters of text1 and the first j of text2; blank = -1, not solved yet)',
    memo.map((row) => row.map(() => '')),
    { rowLabels: ['∅', ...text1.split('')], colLabels: ['∅', ...text2.split('')] },
  );
  for (let i = 0; i <= m; i++) table.keep(i, 0, 'muted');
  for (let j = 0; j <= n; j++) table.keep(0, j, 'muted');
  const vars = v.vars();
  const stack = v.stack('call stack');
  const ctx: Context = {
    text1, text2, v, a, b, table, memo, vars, stack,
    total: { calls: 0, hits: 0, depth: 0 },
    explained: { hit: false },
  };
  vars.set('calls', 0).set('memo hits', 0);
  yield v.frame(
    5,
    `The same recursion on the last letters, plus a memo with one cell per (i, j) pair, all -1 at first. The faded row and column are the empty prefixes, answered directly as 0.`,
  );

  const answer = yield* lcs(ctx, m, n);
  a.pointer('i', null);
  b.pointer('j', null);
  table.mark(m, n, 'found');
  vars.mark('calls', 'active');
  yield v.frame(
    7,
    `The answer is ${answer}, after ${ctx.total.calls} calls: each (i, j) pair is solved at most once. The memo still has ${(m + 1) * (n + 1)} cells, and the call stack reached ${ctx.total.depth} calls deep; with two 1000-letter strings it can reach about 2000.`,
  );
  return answer;
}

const trace: TraceFn<{ text1: string; text2: string }> = (input, v) => capped(run(input, v));

export default trace;
