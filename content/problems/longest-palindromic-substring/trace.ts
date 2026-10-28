import type { ArrayHandle, Frame, TraceFn, VarsHandle, Viz } from '@viz';

const LIMIT = 1500;

interface Ctx {
  v: Viz;
  s: string;
  chars: ArrayHandle;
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

const trace: TraceFn<{ s: string }> = function* ({ s }, v) {
  const n = s.length;
  const ctx: Ctx = {
    v,
    s,
    chars: v.array('s', s.split(''), { style: 'chars' }),
    vars: v.vars(),
    frames: 0,
    labelled: false,
  };
  const { chars, vars } = ctx;
  let bestStart = 0;
  let bestLength = 0;
  vars.set('center', '·').set('left', '·').set('right', '·').set('odd', '·').set('even', '·');
  vars.set('bestStart', 0).set('bestLength', 0).set('best', '""');
  yield* show(
    ctx,
    4,
    'Every palindrome mirrors around its middle: one character (odd length) or the gap between two characters (even length). Try every middle and grow outward while both ends match.',
  );

  for (let center = 0; center < n; center++) {
    vars.set('center', center);
    const odd = yield* expand(ctx, center, center);
    vars.set('odd', odd);
    const even = yield* expand(ctx, center, center + 1);
    vars.set('even', even);
    const length = Math.max(odd, even);
    if (length > bestLength) {
      const previous = bestLength;
      for (let k = bestStart; k < bestStart + bestLength; k++) chars.keep(k, null);
      bestLength = length;
      bestStart = center - Math.floor((length - 1) / 2);
      for (let k = bestStart; k < bestStart + bestLength; k++) chars.keep(k, 'found');
      const best = s.slice(bestStart, bestStart + bestLength);
      chars.range(null).pointer('left', null).pointer('right', null);
      vars.set('best', quote(best)).set('bestStart', bestStart).set('bestLength', bestLength).mark('best', 'found');
      yield* show(
        ctx,
        11,
        `Length ${length} beats the best so far (${previous}). Remember ${quote(best)}: it starts at center − (length − 1) / 2 = ${center} − ${Math.floor((length - 1) / 2)} = ${bestStart}.`,
      );
    }
  }

  chars.range(null).pointer('left', null).pointer('right', null);
  const answer = s.slice(bestStart, bestStart + bestLength);
  const skipped = ctx.frames >= LIMIT ? 'The animation skipped the later middles, which follow the same pattern. ' : '';
  yield v.frame(14, `${skipped}Every middle has been tried. The longest palindrome is ${quote(answer)}, length ${bestLength}.`, 'aha');
  return answer;
};

function* expand(ctx: Ctx, from: number, to: number): Generator<Frame, number, void> {
  const { s, chars, vars } = ctx;
  const n = s.length;
  const odd = from === to;
  let left = from;
  let right = to;
  if (odd) {
    left--;
    right++;
  }
  let grew = false;
  while (left >= 0 && right < n && s[left] === s[right]) {
    chars.pointer('left', left).pointer('right', right).range(left, right).mark(left, 'active').mark(right, 'active');
    vars.set('left', left).set('right', right);
    const piece = s.slice(left, right + 1);
    const label = !ctx.labelled ? 'insight' : undefined;
    ctx.labelled = true;
    const how = grew
      ? 'Both ends match'
      : odd
        ? `Odd middle at s[${from}] = '${s[from]}', and its two neighbours match`
        : `Even middle between s[${from}] and s[${to}], and the two characters match`;
    yield* show(
      ctx,
      18,
      `${how}: s[${left}] = s[${right}] = '${s[left]}', so ${quote(piece)} is a palindrome. Step one character outward on each side.`,
      label,
    );
    grew = true;
    left--;
    right++;
  }

  const length = right - left - 1;
  const atEdge = left < 0 || right >= n;
  chars.pointer('left', left >= 0 ? left : null).pointer('right', right < n ? right : null);
  if (length > 0) chars.range(left + 1, right - 1);
  else chars.range(null);
  if (!atEdge) chars.mark(left, 'bad').mark(right, 'bad');
  vars.set('left', left).set('right', right);
  const reason = atEdge
    ? 'the edge of the string is reached'
    : `s[${left}] = '${s[left]}' and s[${right}] = '${s[right]}' differ`;
  const piece = s.slice(left + 1, right);
  let note: string;
  if (odd && !grew) {
    note = `Odd middle at s[${from}] = '${s[from]}'. A single character is a palindrome, but ${reason}, so it can't grow. Length 1.`;
  } else if (odd) {
    note = `Stop: ${reason}. The longest palindrome around s[${from}] is ${quote(piece)}, length ${length}.`;
  } else if (!grew && to >= n) {
    note = `There is no character after s[${from}], so no even palindrome is centered here.`;
  } else if (!grew) {
    note = `Even middle between s[${from}] and s[${to}]: '${s[from]}' ≠ '${s[to]}', so no even palindrome is centered here.`;
  } else {
    note = `Stop: ${reason}. The even palindrome around the gap after s[${from}] is ${quote(piece)}, length ${length}.`;
  }
  yield* show(ctx, 22, note);
  return length;
}

export default trace;
