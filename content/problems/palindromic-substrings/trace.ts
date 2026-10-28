import type { ArrayHandle, Frame, GridHandle, TraceFn, VarsHandle, Viz } from '@viz';

const LIMIT = 1500;
const GRID_LIMIT = 10;

interface Ctx {
  v: Viz;
  s: string;
  chars: ArrayHandle;
  table: GridHandle | null;
  vars: VarsHandle;
  frames: number;
  labelled: boolean;
}

function* show(ctx: Ctx, line: number, note: string, label?: string): Generator<Frame, void, void> {
  if (ctx.frames >= LIMIT) return;
  ctx.frames++;
  yield ctx.v.frame(line, note, label);
}

const quote = (text: string) => `"${text}"`;
const palindromes = (k: number) => `${k} palindrome${k === 1 ? '' : 's'}`;

const trace: TraceFn<{ s: string }> = function* ({ s }, v) {
  const n = s.length;
  const chars = v.array('s', s.split(''), { style: 'chars' });
  const headers = s.split('').map((ch, i) => `${i} ${ch}`);
  const table = n <= GRID_LIMIT
    ? v.grid(
      'is s[i..j] a palindrome?  (row i = start, column j = end)',
      Array.from({ length: n }, () => Array.from({ length: n }, () => '')),
      { rowLabels: headers, colLabels: headers },
    )
    : null;
  if (table) for (let i = 0; i < n; i++) for (let j = 0; j < i; j++) table.keep(i, j, 'muted');
  const vars = v.vars();
  const ctx: Ctx = { v, s, chars, table, vars, frames: 0, labelled: false };
  let count = 0;
  vars.set('center', '·').set('left', '·').set('right', '·').set('found', '·').set('count', count);
  yield* show(
    ctx,
    3,
    'Every palindrome has exactly one middle: a character (odd length) or the gap between two characters (even length). Grow outward from each middle: every successful step uncovers one new palindrome.',
  );

  for (let center = 0; center < n; center++) {
    vars.set('center', center);
    const odd = yield* expand(ctx, center, center);
    count += odd;
    vars.set('count', count).mark('count', 'active');
    if (odd > 0) yield* show(ctx, 5, `Add the ${palindromes(odd)} centered on s[${center}]: count = ${count}.`);
    const even = yield* expand(ctx, center, center + 1);
    count += even;
    vars.set('count', count).mark('count', 'active');
    if (even > 0) yield* show(ctx, 6, `Add the ${palindromes(even)} centered after s[${center}]: count = ${count}.`);
  }

  chars.range(null).pointer('left', null).pointer('right', null);
  vars.mark('count', 'found');
  const skipped = ctx.frames >= LIMIT ? 'The animation skipped the later middles, which follow the same pattern. ' : '';
  const cells = table ? ` That is one ✓ in the table for each of them.` : '';
  yield v.frame(8, `${skipped}All ${2 * n - 1} middles are done: s has ${palindromes(count)}.${cells}`, 'aha');
  return count;
};

function* expand(ctx: Ctx, from: number, to: number): Generator<Frame, number, void> {
  const { s, chars, table, vars } = ctx;
  const n = s.length;
  const odd = from === to;
  let left = from;
  let right = to;
  let found = 0;
  vars.set('found', found);
  while (left >= 0 && right < n && s[left] === s[right]) {
    found++;
    const piece = s.slice(left, right + 1);
    chars.pointer('left', left).pointer('right', right).range(left, right).mark(left, 'active').mark(right, 'active');
    if (table) table.set(left, right, '✓').keep(left, right, 'found').mark(left, right, 'active');
    vars.set('left', left).set('right', right).set('found', found).mark('found', 'active');
    let note: string;
    if (found === 1 && odd) {
      note = `Odd middle at s[${from}]. The single letter '${s[from]}' is a palindrome on its own: found = 1.`;
    } else if (found === 1) {
      note = `Even middle between s[${from}] and s[${to}]: both are '${s[from]}', so ${quote(piece)} is a palindrome: found = 1.`;
    } else {
      note = `s[${left}] = s[${right}] = '${s[left]}' wrap the palindrome inside them, so ${quote(piece)} is one too: found = ${found}.`;
    }
    const label = !ctx.labelled && piece.length > 1 ? 'insight' : undefined;
    if (label) ctx.labelled = true;
    yield* show(ctx, 14, note, label);
    left--;
    right++;
  }

  const atEdge = left < 0 || right >= n;
  chars.pointer('left', left >= 0 ? left : null).pointer('right', right < n ? right : null);
  if (found > 0) chars.range(left + 1, right - 1);
  else chars.range(null);
  if (!atEdge) {
    chars.mark(left, 'bad').mark(right, 'bad');
    if (table) table.set(left, right, '✗').keep(left, right, 'bad').mark(left, right, 'bad');
  }
  vars.set('left', left).set('right', right);
  let note: string;
  if (!odd && found === 0 && to >= n) {
    note = `There is no character after s[${from}], so no even palindrome can be centered here.`;
  } else if (!odd && found === 0) {
    note = `Even middle between s[${from}] and s[${to}]: '${s[from]}' ≠ '${s[to]}', so no palindrome is centered here.`;
  } else {
    const reason = atEdge
      ? 'the edge of the string is reached'
      : `s[${left}] = '${s[left]}' and s[${right}] = '${s[right]}' differ, and every longer substring around this middle contains that pair`;
    note = `Stop: ${reason}. This middle gives ${palindromes(found)}.`;
  }
  yield* show(ctx, 18, note);
  return found;
}

export default trace;
