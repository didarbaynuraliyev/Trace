import type { ArrayHandle, Frame, GridHandle, MapHandle, SeqHandle, TraceFn, TreeHandle, VarsHandle, Viz } from '@viz';

const LIMIT = 1500;
const YES = '✓';
const NO = '✗';

interface Ctx {
  v: Viz;
  s: string;
  chars: ArrayHandle;
  grid: GridHandle;
  vars: VarsHandle;
  parts: ArrayHandle;
  tree: TreeHandle | null;
  found: MapHandle;
  calls: SeqHandle;
  table: boolean[][];
  current: string[];
  result: string[][];
  lookups: number;
  frames: number;
  shownLookup: boolean;
}

const fmt = (xs: readonly string[]) => `[${xs.join(', ')}]`;

function twoPointerComparisons(s: string): number {
  let count = 0;
  const walk = (start: number) => {
    for (let end = start; end < s.length; end++) {
      let lo = start;
      let hi = end;
      let ok = true;
      while (lo < hi) {
        count++;
        if (s[lo] !== s[hi]) {
          ok = false;
          break;
        }
        lo++;
        hi--;
      }
      if (ok) walk(end + 1);
    }
  };
  walk(0);
  return count;
}

function* show(ctx: Ctx, line: number, note: string): Generator<Frame, void, void> {
  if (ctx.frames >= LIMIT) return;
  ctx.frames++;
  yield ctx.v.frame(line, note);
}

function focus(ctx: Ctx, start: number, end: number | null) {
  const n = ctx.s.length;
  for (let j = 0; j < n; j++) ctx.chars.keep(j, j < start ? 'done' : null);
  ctx.chars.pointer('start', start < n ? start : null).pointer('end', end);
  if (end === null) ctx.chars.range(null);
  else ctx.chars.range(start, end);
}

const trace: TraceFn<{ s: string }> = function* ({ s }, v) {
  const n = s.length;
  const labels = s.split('').map((c, i) => `${i} ${c}`);
  const ctx: Ctx = {
    v,
    s,
    chars: v.array('s', s.split(''), { style: 'chars' }),
    grid: v.grid(
      'palindrome[lo][hi]',
      Array.from({ length: n }, () => Array.from({ length: n }, () => '')),
      { rowLabels: labels, colLabels: labels },
    ),
    vars: v.vars(),
    parts: v.array('parts', []),
    tree: n <= 5 ? v.tree('decision tree  (node = piece cut off)', [], { mode: 'nary' }) : null,
    found: v.map('result'),
    calls: v.stack('call stack'),
    table: Array.from({ length: n }, () => new Array<boolean>(n).fill(false)),
    current: [],
    result: [],
    lookups: 0,
    frames: 0,
    shownLookup: false,
  };
  const { grid, vars, chars, table } = ctx;
  for (let r = 0; r < n; r++) for (let c = 0; c < r; c++) grid.keep(r, c, 'muted');
  let cells = 0;
  let comparisons = 0;
  vars.set('cells filled', 0).set('character comparisons', 0).set('lookups', 0);
  yield* show(
    ctx,
    4,
    `Before searching, record for every pair lo ≤ hi whether s[lo..hi] is a palindrome: ${(n * (n + 1)) / 2} cells, filled from the bottom row up so the inside of each piece is already known.`,
  );

  for (let lo = n - 1; lo >= 0; lo--) {
    for (let hi = lo; hi < n; hi++) {
      comparisons++;
      const same = s[lo] === s[hi];
      const inner = hi - lo < 2 || table[lo + 1][hi - 1];
      table[lo][hi] = same && inner;
      cells++;
      grid.set(lo, hi, table[lo][hi] ? YES : NO).keep(lo, hi, table[lo][hi] ? 'found' : null).mark(lo, hi, 'active');
      chars.range(lo, hi).mark([lo, hi], same ? 'compare' : 'bad');
      vars.set('cells filled', cells).set('character comparisons', comparisons);
      const piece = `"${s.slice(lo, hi + 1)}"`;
      let note: string;
      if (hi === lo) {
        note = `palindrome[${lo}][${hi}]: a single letter, '${s[lo]}', is always a palindrome.`;
      } else if (!same) {
        note = `palindrome[${lo}][${hi}]: ${piece} starts with '${s[lo]}' and ends with '${s[hi]}', so it is not a palindrome.`;
      } else if (hi - lo === 1) {
        note = `palindrome[${lo}][${hi}]: ${piece} is two equal letters, a palindrome.`;
      } else {
        grid.mark(lo + 1, hi - 1, 'compare');
        note = `palindrome[${lo}][${hi}]: both ends are '${s[lo]}', so ${piece} is a palindrome exactly when its inside is: palindrome[${lo + 1}][${hi - 1}] = ${table[lo + 1][hi - 1] ? YES : NO}.`;
      }
      yield* show(ctx, 7, note);
    }
  }
  chars.range(null);
  vars.mark('cells filled', 'done');
  yield* show(
    ctx,
    11,
    `The table is complete after ${cells} cells and ${comparisons} character comparisons. From now on, checking a piece is one lookup.`,
  );

  const root = ctx.tree ? ctx.tree.add('·') : null;
  if (ctx.tree) ctx.tree.setRoot(root);
  yield* backtrack(ctx, 0, root);
  focus(ctx, 0, null);
  chars.pointer('start', null);
  const skipped = ctx.frames >= LIMIT ? 'The animation skipped the later steps, which repeat the same pattern. ' : '';
  vars.mark('lookups', 'done');
  const direct = twoPointerComparisons(s);
  const verdict = direct > comparisons
    ? `Checking each piece with two pointers would have compared ${direct.toLocaleString('en-US')} characters, so here the table saves work, at the price of n² memory.`
    : `Checking each piece with two pointers would have compared only ${direct.toLocaleString('en-US')} characters, so on this string the table costs more than it saves, plus n² memory.`;
  const splits = ctx.result.length === 1 ? 'The only palindrome split is recorded.' : `All ${ctx.result.length} palindrome splits are recorded.`;
  yield v.frame(
    12,
    `${skipped}${splits} The search made ${ctx.lookups.toLocaleString('en-US')} lookups and compared no characters, after ${comparisons} comparisons to fill the table. ${verdict}`,
  );
  return ctx.result;
};

function* backtrack(ctx: Ctx, start: number, node: string | null): Generator<Frame, void, void> {
  const { s, grid, parts, tree, calls, current, table } = ctx;
  const n = s.length;
  calls.push(`backtrack(start=${start}, ${fmt(current)})`);
  if (start === n) {
    focus(ctx, start, null);
    ctx.result.push([...current]);
    const k = ctx.result.length - 1;
    ctx.found.set(k, [...current]).mark(k, 'found');
    if (tree && node) tree.keep(node, 'found');
    yield* show(ctx, 17, `start = ${n} is past the last character: the pieces ${fmt(current)} cover all of s. Store a copy.`);
    calls.pop();
    return;
  }

  for (let end = start; end < n; end++) {
    const piece = s.slice(start, end + 1);
    focus(ctx, start, end);
    if (tree && node) tree.mark(node, 'active');
    ctx.lookups++;
    ctx.vars.set('lookups', ctx.lookups).mark('lookups', 'active');
    grid.mark(start, end, 'active');
    if (!table[start][end]) {
      if (tree && node) tree.keep(tree.addChild(node, piece), 'bad');
      grid.mark(start, end, 'bad');
      const then = end + 1 < n ? 'Try a longer one.' : 'No longer piece exists, so this call is finished.';
      const note = ctx.shownLookup
        ? `palindrome[${start}][${end}] = ${NO}: "${piece}" is skipped. ${then}`
        : `palindrome[${start}][${end}] = ${NO}, so "${piece}" is skipped without comparing a single character. ${then}`;
      ctx.shownLookup = true;
      yield* show(ctx, 22, note);
      continue;
    }

    for (let j = start; j <= end; j++) ctx.chars.mark(j, 'found');
    current.push(piece);
    parts.push(piece);
    const child = tree && node ? tree.addChild(node, piece) : null;
    if (tree && child) tree.mark(child, 'active');
    const rest = end + 1 < n ? `Partition the rest from index ${end + 1}.` : 'Nothing is left after it.';
    yield* show(ctx, 24, `palindrome[${start}][${end}] = ${YES}: cut off "${piece}", parts = ${fmt(current)}. ${rest}`);
    yield* backtrack(ctx, end + 1, child);

    current.pop();
    parts.pop();
    focus(ctx, start, end);
    if (tree && node) tree.mark(node, 'active');
    const next = end + 1 < n
      ? `Remove "${piece}" and try a longer piece from index ${start}.`
      : `Remove "${piece}". It reached the end of s, so this call is finished.`;
    yield* show(ctx, 26, next);
  }
  calls.pop();
}

export default trace;
