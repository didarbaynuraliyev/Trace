import type { Frame, TraceFn } from '@viz';

const LIMIT = 1500;

const trace: TraceFn<{ heights: number[] }> = function* ({ heights: h }, v) {
  const n = h.length;
  const bars = v.array('heights', h, { style: 'bars' });
  const vars = v.vars();
  const stack = v.stack('call stack');

  let calls = 0;
  let scans = 0;
  let bestSeen = 0;
  let bestSpan: [number, number] | null = null;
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

  vars.set('calls', 0).set('scans', 0).set('best', 0);
  const f0 = emit(
    3,
    `In any range [lo..hi], the widest rectangle using the shortest bar spans the whole range; every taller rectangle sits strictly left or right of that minimum.`,
  );
  if (f0) yield f0;

  function* bestIn(lo: number, hi: number): Generator<Frame, number, void> {
    calls++;
    if (lo > hi) {
      return 0;
    }

    let minIndex = lo;
    for (let i = lo + 1; i <= hi; i++) {
      scans++;
      if (h[i] < h[minIndex]) {
        minIndex = i;
      }
    }

    const width = hi - lo + 1;
    const across = h[minIndex] * width;
    if (across > bestSeen) {
      bestSeen = across;
      bestSpan = [lo, hi];
    }

    const pushed = !capped;
    if (pushed) {
      stack.push(`bestIn(${lo}, ${hi})`).mark(stack.length - 1, 'active');
      bars.range(lo, hi).pointer('min', minIndex);
      const spanIdx = Array.from({ length: width }, (_, k) => lo + k);
      const lopsided = width >= 3 && (minIndex === lo || minIndex === hi);
      bars.mark(spanIdx, lopsided ? 'bad' : 'active').mark(minIndex, 'compare');
      vars
        .set('calls', calls)
        .set('scans', scans)
        .set('across', across)
        .set('best', bestSeen);
      if (lopsided) vars.mark('scans', 'bad');
      const f = emit(
        16,
        lopsided
          ? `bestIn(${lo}, ${hi}) scanned ${width - 1} bar${width - 1 === 1 ? '' : 's'} to find min h[${minIndex}] = ${h[minIndex]} (across = ${across}), splitting into 0 and ${width - 1} bars — quadratic peel!`
          : `bestIn(${lo}, ${hi}): min is bar ${minIndex} (height ${h[minIndex]}), full-span area = ${h[minIndex]} × ${width} = ${across}. Split around bar ${minIndex}.`,
      );
      if (f) yield f;
    }

    const leftBest = yield* bestIn(lo, minIndex - 1);
    const rightBest = yield* bestIn(minIndex + 1, hi);
    const res = Math.max(across, leftBest, rightBest);

    if (pushed) {
      if (stack.length > 0) stack.mark(stack.length - 1, 'done');
      bars.range(lo, hi).pointer('min', null);
      vars.set('calls', calls).set('scans', scans).set('best', bestSeen);
      if (lo < hi) {
        const fr = emit(
          19,
          `bestIn(${lo}, ${hi}) = max(across ${across}, left ${leftBest}, right ${rightBest}) = ${res}.`,
        );
        if (fr) yield fr;
      }
      stack.pop();
    }

    return res;
  }

  const answer = yield* bestIn(0, n - 1);

  bars.pointer('min', null).range(null);
  if (bestSpan) {
    bars.range(bestSpan[0], bestSpan[1]);
    bars.mark(Array.from({ length: bestSpan[1] - bestSpan[0] + 1 }, (_, k) => bestSpan![0] + k), 'found');
  }
  vars.set('calls', calls).set('scans', scans).set('best', answer).mark('best', 'found');
  if (scans > 2 * n) vars.mark('scans', 'bad');
  yield v.frame(
    3,
    capped
      ? `Animation capped early; ${calls} recursive calls and ${scans} comparisons produced best area ${answer}.`
      : `Finished after ${calls} calls and ${scans} height comparisons — largest rectangle area is ${answer}.`,
    'aha',
  );
  return answer;
};

export default trace;
