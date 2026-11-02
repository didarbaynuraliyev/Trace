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

function* run({ s, t }: { s: string; t: string }, v: Viz): Generator<Frame, string, void> {
  const chars = v.array('s', s.split(''), { style: 'chars' });
  const vars = v.vars();
  const targetMap = v.map('target  (t counts)');
  const winMap = v.map('window  (current counts)');

  const target = new Array<number>(128).fill(0);
  for (let i = 0; i < t.length; i++) {
    const code = t.charCodeAt(i);
    target[code]++;
    targetMap.set(t[i], target[code]);
  }

  const window = new Array<number>(128).fill(0);
  let bestLeft = 0;
  let bestLength = Infinity;
  let left = 0;
  let slotChecks = 0;

  const covers = () => {
    for (let c = 65; c <= 122; c++) {
      slotChecks++;
      if (window[c] < target[c]) return false;
    }
    return true;
  };

  vars.set('best', 'none').set('array checks', 0);
  yield v.frame(5, 'Slide [left, right] across s, scanning ASCII slots A..z inside covers() on every grow and shrink.');

  for (let right = 0; right < s.length; right++) {
    const ch = s[right];
    const code = s.charCodeAt(right);
    window[code]++;
    if (target[code] > 0) winMap.set(ch, window[code]).mark(ch, 'active');
    chars.pointer('left', left).pointer('right', right).range(left, right).mark(right, 'active');

    let ok = covers();
    vars.set('array checks', slotChecks).mark('array checks', 'active');
    if (!ok) {
      yield v.frame(13, `Add '${ch}': covers() scans count slots (${slotChecks} checks total)—still missing characters of t.`);
    }

    while (ok) {
      const len = right - left + 1;
      if (len < bestLength) {
        bestLeft = left;
        bestLength = len;
        for (let k = left; k <= right; k++) chars.mark(k, 'found');
        vars.set('best', `"${s.slice(left, right + 1)}"`).mark('best', 'found');
        yield v.frame(16, `covers() returned true: "${s.slice(left, right + 1)}" (length ${len}) is a new shortest window.`);
      } else {
        yield v.frame(14, `covers() returned true: "${s.slice(left, right + 1)}" is valid, length ${len} ≥ best (${bestLength}).`);
      }

      const out = s[left];
      const outCode = s.charCodeAt(left);
      window[outCode]--;
      if (target[outCode] > 0) winMap.set(out, window[outCode]).mark(out, 'compare');
      chars.keep(left, 'muted');
      left++;
      chars.pointer('left', left).range(left <= right ? left : null, right);
      ok = covers();
      vars.set('array checks', slotChecks).mark('array checks', 'bad');
      yield v.frame(
        19,
        `Drop '${out}' (left=${left}) and re-scan counts in covers() → ${ok ? 'still valid' : 'no longer covers t'}.`,
      );
    }
  }

  chars.pointer('left', null).pointer('right', null);
  if (bestLength === Infinity) {
    chars.range(null);
    yield v.frame(22, `No valid window found after ${slotChecks} count-slot checks.`, 'aha');
    return '';
  }
  const ans = s.slice(bestLeft, bestLeft + bestLength);
  for (let k = 0; k < s.length; k++) chars.keep(k, k >= bestLeft && k < bestLeft + bestLength ? 'found' : null);
  chars.range(bestLeft, bestLeft + bestLength - 1);
  yield v.frame(22, `Shortest window is "${ans}" after ${slotChecks} count-slot comparisons in covers().`, 'aha');
  return ans;
}

const trace: TraceFn<{ s: string; t: string }> = (input, v) => capped(run(input, v));

export default trace;
