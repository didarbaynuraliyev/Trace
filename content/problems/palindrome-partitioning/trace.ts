import type { ArrayHandle, Frame, MapHandle, SeqHandle, TraceFn, TreeHandle, Viz } from '@viz';

const LIMIT = 1500;

interface Ctx {
  v: Viz;
  s: string;
  chars: ArrayHandle;
  parts: ArrayHandle;
  tree: TreeHandle | null;
  found: MapHandle;
  calls: SeqHandle;
  current: string[];
  result: string[][];
  frames: number;
  labelled: boolean;
}

const fmt = (xs: readonly string[]) => `[${xs.join(', ')}]`;

function* show(ctx: Ctx, line: number, note: string, label?: string): Generator<Frame, void, void> {
  if (ctx.frames >= LIMIT) return;
  ctx.frames++;
  yield ctx.v.frame(line, note, label);
}

function mismatch(s: string, lo: number, hi: number): [number, number] | null {
  while (lo < hi) {
    if (s[lo] !== s[hi]) return [lo, hi];
    lo++;
    hi--;
  }
  return null;
}

function focus(ctx: Ctx, start: number, end: number | null) {
  const n = ctx.s.length;
  for (let j = 0; j < n; j++) ctx.chars.keep(j, j < start ? 'done' : null);
  ctx.chars.pointer('start', start < n ? start : null).pointer('end', end);
  if (end === null) ctx.chars.range(null);
  else ctx.chars.range(start, end);
}

const trace: TraceFn<{ s: string }> = function* ({ s }, v) {
  const ctx: Ctx = {
    v,
    s,
    chars: v.array('s', s.split(''), { style: 'chars' }),
    parts: v.array('parts', []),
    tree: s.length <= 5 ? v.tree('decision tree  (node = piece cut off)', [], { mode: 'nary' }) : null,
    found: v.map('result'),
    calls: v.stack('call stack'),
    current: [],
    result: [],
    frames: 0,
    labelled: false,
  };
  const root = ctx.tree ? ctx.tree.add('·') : null;
  if (ctx.tree) ctx.tree.setRoot(root);
  yield* show(ctx, 4, `Cut "${s}" into pieces from left to right. A piece may be cut off only if it is a palindrome.`);
  yield* backtrack(ctx, 0, root);
  focus(ctx, 0, null);
  ctx.chars.pointer('start', null);
  const skipped = ctx.frames >= LIMIT ? 'The animation skipped the later steps, which repeat the same pattern. ' : '';
  yield v.frame(5, `${skipped}All ${ctx.result.length} palindrome splits are recorded.`);
  return ctx.result;
};

function* backtrack(ctx: Ctx, start: number, node: string | null): Generator<Frame, void, void> {
  const { s, chars, parts, tree, calls, current } = ctx;
  const n = s.length;
  calls.push(`backtrack(start=${start}, ${fmt(current)})`);
  if (start === n) {
    focus(ctx, start, null);
    ctx.result.push([...current]);
    const k = ctx.result.length - 1;
    ctx.found.set(k, [...current]).mark(k, 'found');
    if (tree && node) tree.keep(node, 'found');
    yield* show(ctx, 10, `start = ${n} is past the last character: the pieces ${fmt(current)} cover all of s. Store a copy.`);
    calls.pop();
    return;
  }

  for (let end = start; end < n; end++) {
    const piece = s.slice(start, end + 1);
    focus(ctx, start, end);
    if (tree && node) tree.mark(node, 'active');
    const bad = mismatch(s, start, end);
    if (bad) {
      chars.mark(bad[0], 'bad').mark(bad[1], 'bad');
      if (tree && node) tree.keep(tree.addChild(node, piece), 'bad');
      const then = end + 1 < n ? 'try a longer one' : 'and no longer piece exists, so this call is finished';
      yield* show(
        ctx,
        15,
        `"${piece}" is not a palindrome: s[${bad[0]}] = '${s[bad[0]]}' but s[${bad[1]}] = '${s[bad[1]]}'. No valid split uses this piece here, so ${then}.`,
      );
      continue;
    }

    for (let j = start; j <= end; j++) chars.mark(j, 'found');
    current.push(piece);
    parts.push(piece);
    const child = tree && node ? tree.addChild(node, piece) : null;
    if (tree && child) tree.mark(child, 'active');
    const label = !ctx.labelled && piece.length > 1 ? 'insight' : undefined;
    if (label) ctx.labelled = true;
    const kind = piece.length === 1 ? 'is a single letter, which is always a palindrome' : 'reads the same both ways';
    const rest = end + 1 < n ? `Now partition the rest, starting at index ${end + 1}.` : 'Nothing is left after it.';
    yield* show(ctx, 17, `"${piece}" ${kind}. Cut it off: parts = ${fmt(current)}. ${rest}`, label);
    yield* backtrack(ctx, end + 1, child);

    current.pop();
    parts.pop();
    focus(ctx, start, end);
    if (tree && node) tree.mark(node, 'active');
    const next = end + 1 < n
      ? `Remove "${piece}" and try a longer piece starting at index ${start}.`
      : `Remove "${piece}". It already reached the end of s, so this call is finished.`;
    const head = end + 1 === n
      ? `Back from ${fmt([...current, piece])}.`
      : `Every split that begins with ${fmt([...current, piece])} is recorded.`;
    yield* show(ctx, 19, `${head} ${next}`);
  }
  calls.pop();
}

export default trace;
