import type { TraceFn } from '@viz';

const LIMIT = 1500;

const trace: TraceFn<{ heights: number[] }> = function* ({ heights: h }, v) {
  const n = h.length;
  const bars = v.array('heights', h, { style: 'bars' });
  const vars = v.vars();

  let best = 0;
  let bestSpan: [number, number] | null = null;
  let pairs = 0;
  let frames = 0;
  let capped = false;
  const emit = (line: number, note: string, label?: string) => {
    if (frames >= LIMIT) {
      capped = true;
      return null;
    }
    frames++;
    return v.frame(line, note, label);
  };

  vars.set('best', 0).set('pairs', 0);
  const f0 = emit(
    3,
    `Try every pair of edges (left, right), maintaining the shortest bar minHeight across the span (${(n * (n + 1)) / 2} spans in all).`,
  );
  if (f0) yield f0;

  for (let left = 0; left < n; left++) {
    let minHeight = h[left];
    for (let right = left; right < n; right++) {
      pairs++;
      minHeight = Math.min(minHeight, h[right]);
      const width = right - left + 1;
      const area = minHeight * width;
      const improved = area > best;
      if (improved) {
        best = area;
        bestSpan = [left, right];
      }

      if (!capped) {
        bars.pointer('left', left).pointer('right', right).range(left, right);
        const maxPossibleFromHere = minHeight * (n - left);
        const hopeless = !improved && (minHeight === 0 || maxPossibleFromHere <= best);
        const spanIdx = Array.from({ length: width }, (_, k) => left + k);
        bars.mark(spanIdx, improved ? 'found' : hopeless ? 'bad' : 'active');
        vars
          .set('minHeight', minHeight)
          .set('area', area)
          .set('best', best)
          .set('pairs', pairs);
        if (improved) vars.mark('best', 'found');
        else if (hopeless) vars.mark('pairs', 'bad');

        const f = emit(
          8,
          minHeight === 0
            ? `Span [${left}..${right}]: height 0 zeroes out this span and every wider right ≥ ${right}, yet the loop keeps scanning.`
            : hopeless
              ? `Span [${left}..${right}]: minHeight = ${minHeight} gives ${minHeight} × ${width} = ${area} (even reaching index ${n - 1} can't exceed ${maxPossibleFromHere} ≤ ${best}).`
              : `Span [${left}..${right}]: minHeight = ${minHeight}, width = ${width} → area = ${area}${improved ? ' (new best!)' : ` ≤ best = ${best}`}.`,
        );
        if (f) yield f;
      }
    }
    bars.keep(left, 'done');
  }

  bars.pointer('left', null).pointer('right', null).range(null);
  if (bestSpan) {
    bars.range(bestSpan[0], bestSpan[1]);
    bars.mark(Array.from({ length: bestSpan[1] - bestSpan[0] + 1 }, (_, k) => bestSpan![0] + k), 'found');
  }
  vars.set('best', best).set('pairs', pairs).mark('best', 'found');
  if (pairs > n) vars.mark('pairs', 'bad');
  yield v.frame(
    11,
    capped
      ? `Animation capped early; checked all ${pairs} spans — largest rectangle area is ${best}.`
      : `Checked all ${pairs} spans across ${n} bars — largest rectangle area is ${best}.`,
    'aha',
  );
  return best;
};

export default trace;
