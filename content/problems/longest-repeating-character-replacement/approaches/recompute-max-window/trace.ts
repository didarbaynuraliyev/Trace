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

function* run({ s, k }: { s: string; k: number }, v: Viz): Generator<Frame, number, void> {
  const chars = v.array('s', s.split(''), { style: 'chars' });
  const vars = v.vars();
  const countsMap = v.map('counts  (letter → count in window)');
  const freq: Record<string, number> = {};
  let left = 0;
  let best = 0;
  let bestLeft = 0;
  let alphabetScans = 0;

  const maxCount = () => {
    alphabetScans += 26;
    let m = 0;
    for (const val of Object.values(freq)) m = Math.max(m, val);
    return m;
  };

  vars.set('k', k).set('best', 0).set('26-slot checks', 0);
  yield v.frame(6, 'Slide [left, right] across s, scanning all 26 letter counts inside maxCount() every time the while condition runs.');

  for (let right = 0; right < s.length; right++) {
    const ch = s[right];
    freq[ch] = (freq[ch] ?? 0) + 1;
    countsMap.set(ch, freq[ch]).mark(ch, 'active');
    chars.pointer('left', left).pointer('right', right).range(left, right).mark(right, 'active');

    let max = maxCount();
    vars.set('maxCount', max).set('26-slot checks', alphabetScans).mark('26-slot checks', 'active');
    yield v.frame(7, `Add '${ch}' (count ${freq[ch]}); scan 26 slots → maxCount = ${max} (${alphabetScans} slot reads so far).`);

    while (right - left + 1 - max > k) {
      const out = s[left];
      freq[out]--;
      countsMap.set(out, freq[out]).mark(out, 'compare');
      chars.keep(left, 'muted').mark(left, 'bad');
      left++;
      max = maxCount();
      chars.pointer('left', left).range(left, right);
      vars.set('maxCount', max).set('26-slot checks', alphabetScans).mark('26-slot checks', 'bad');
      yield v.frame(
        10,
        `Too many changes needed → drop '${out}', advance left to ${left}, and scan 26 slots again (maxCount = ${max}).`,
      );
    }

    const len = right - left + 1;
    if (len > best) {
      best = len;
      bestLeft = left;
      vars.set('best', best).mark('best', 'found');
      yield v.frame(12, `Valid window "${s.slice(left, right + 1)}" of length ${len} → new best ${best}.`);
    } else {
      yield v.frame(12, `Valid window "${s.slice(left, right + 1)}" of length ${len} ≤ best (${best}).`);
    }
  }

  chars.pointer('left', null).pointer('right', null).range(bestLeft, bestLeft + best - 1);
  for (let i = 0; i < s.length; i++) chars.keep(i, i >= bestLeft && i < bestLeft + best ? 'found' : null);
  vars.mark('26-slot checks', 'active');
  yield v.frame(14, `Best length is ${best}, after ${alphabetScans} array-slot reads across maxCount() calls.`, 'aha');
  return best;
}

const trace: TraceFn<{ s: string; k: number }> = (input, v) => capped(run(input, v));

export default trace;
