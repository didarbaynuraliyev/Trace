import type { TraceFn } from '@viz';

const trace: TraceFn<{ s: string; k: number }> = function* ({ s, k }, v) {
  const chars = v.array('s', s.split(''), { style: 'chars' });
  const vars = v.vars();
  const counts = v.map('counts  (letter → count in window)');
  const count: Record<string, number> = {};
  const text = (lo: number, hi: number) => `"${s.slice(lo, hi + 1)}"`;
  const times = (n: number) => (n === 1 ? 'once' : `${n} times`);
  const letters = (n: number) => (n === 1 ? '1 letter' : `${n} letters`);
  const mostCommon = () => {
    let top = '';
    for (const letter of Object.keys(count)) {
      if (top === '' || count[letter] > count[top]) top = letter;
    }
    return top;
  };
  const markOthers = (lo: number, hi: number, keepLetter: string, mark: 'bad' | 'compare') => {
    for (let i = lo; i <= hi; i++) {
      if (s[i] !== keepLetter) chars.mark(i, mark);
    }
  };
  let left = 0;
  let maxFreq = 0;
  let best = 0;
  let bestLeft = 0;
  let labelled = false;

  vars.set('k', k).set('left', left).set('maxFreq', maxFreq).set('best', best);
  yield v.frame(6, `The window starts empty. It stays valid as long as at most k = ${k} of its letters need overwriting.`);

  for (let right = 0; right < s.length; right++) {
    const c = s[right];
    count[c] = (count[c] ?? 0) + 1;
    const grew = count[c] > maxFreq;
    maxFreq = Math.max(maxFreq, count[c]);
    counts.set(c, count[c]).mark(c, 'active');
    vars.set('right', right).set('maxFreq', maxFreq);
    if (grew) vars.mark('maxFreq', 'active');
    chars.pointer('left', left).pointer('right', right).range(left, right).mark(right, 'active');
    yield v.frame(
      10,
      grew
        ? `Add '${c}'. It now appears ${times(count[c])}, the highest count so far, so maxFreq rises to ${maxFreq}.`
        : `Add '${c}'. It now appears ${times(count[c])}, so maxFreq stays ${maxFreq}.`,
    );

    while (right - left + 1 - maxFreq > k) {
      const length = right - left + 1;
      markOthers(left, right, mostCommon(), 'bad');
      vars.set('changes', length - maxFreq).mark('changes', 'bad');
      yield v.frame(
        11,
        `${text(left, right)}: length ${length} − maxFreq ${maxFreq} = ${letters(length - maxFreq)} to overwrite, but k = ${k}. The window is too costly.`,
      );
      const out = s[left];
      count[out]--;
      counts.set(out, count[out]).mark(out, 'compare');
      chars.keep(left, 'muted');
      left++;
      chars.pointer('left', left).range(left, right);
      vars.set('left', left).mark('left', 'active');
      const label = labelled ? undefined : 'insight';
      labelled = true;
      yield v.frame(
        13,
        `Drop '${out}' from the left (its count falls to ${count[out]}). The window gained a letter on the right and lost one on the left, so it slides forward at the same length.`,
        label,
      );
    }

    const length = right - left + 1;
    const top = mostCommon();
    vars.set('changes', length - maxFreq).mark('changes', 'active');
    if (count[top] < maxFreq) {
      markOthers(left, right, top, 'compare');
      yield v.frame(
        11,
        `maxFreq is still ${maxFreq} from an earlier window, but in ${text(left, right)} the most common letter appears only ${times(count[top])}. The check passes anyway. That's harmless: this window is no longer than best, so it can't raise the answer.`,
      );
    } else if (length === maxFreq) {
      yield v.frame(11, `${text(left, right)} is already one repeated letter. It needs no changes.`);
    } else {
      markOthers(left, right, top, 'compare');
      yield v.frame(
        11,
        `${text(left, right)}: keep every '${top}' and overwrite the other ${letters(length - maxFreq)}. That fits within k = ${k}, so the window is valid.`,
      );
    }

    if (length > best) {
      best = length;
      bestLeft = left;
      vars.set('best', best).mark('best', 'found');
      yield v.frame(15, `A valid window of length ${length}: a new best.`);
    } else {
      yield v.frame(15, `Length ${length} doesn't beat the best (${best}).`);
    }
  }

  const bestRight = bestLeft + best - 1;
  const inBest: Record<string, number> = {};
  let keepLetter = '';
  for (let i = bestLeft; i <= bestRight; i++) {
    inBest[s[i]] = (inBest[s[i]] ?? 0) + 1;
    if (keepLetter === '' || inBest[s[i]] > inBest[keepLetter]) keepLetter = s[i];
  }
  for (let i = 0; i < s.length; i++) chars.keep(i, i >= bestLeft && i <= bestRight ? 'found' : null);
  chars.pointer('left', null).pointer('right', null).range(bestLeft, bestRight);
  vars.mark('best', 'found');
  const changes = best - inBest[keepLetter];
  yield v.frame(
    17,
    changes === 0
      ? `The best window is ${text(bestLeft, bestRight)}, already one repeated letter. The answer is ${best}.`
      : `The best window is ${text(bestLeft, bestRight)}: overwrite ${changes} letter${changes === 1 ? '' : 's'} with '${keepLetter}' to get ${best} equal letters.`,
  );
  return best;
};

export default trace;
