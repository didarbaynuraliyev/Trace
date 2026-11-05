import type { TraceFn } from '@viz';

const FRAME_BUDGET = 1500;
const quote = (text: string) => `"${text}"`;
const plural = (k: number, word: string) => `${k} ${word}${k === 1 ? '' : 's'}`;

const trace: TraceFn<{ s: string }> = function* ({ s }, v) {
  const n = s.length;
  const chars = v.array('s', s.split(''), { style: 'chars' });
  const vars = v.vars();
  let budget = FRAME_BUDGET;
  const live = () => budget-- > 0;
  let bestStart = 0;
  let bestLength = 0;
  let checked = 0;
  let comparisons = 0;
  let repeated = 0;
  vars.set('best', '""').set('bestLength', 0).set('substrings checked', 0).set('comparisons', 0).set('repeated', 0);
  yield v.frame(
    5,
    'Try every substring s[i..j]. Check each one on its own, from both ends inward, and keep the longest one that reads the same both ways.',
  );

  for (let i = 0; i < n; i++) {
    for (let j = i; j < n; j++) {
      let left = i;
      let right = j;
      let steps = 0;
      let palindrome = true;
      while (left < right) {
        steps++;
        if (s[left] !== s[right]) {
          palindrome = false;
          break;
        }
        left++;
        right--;
      }
      checked++;
      comparisons += steps;
      const again = Math.max(0, steps - 1);
      repeated += again;
      const length = j - i + 1;
      const wins = palindrome && length > bestLength;
      vars.set('substrings checked', checked).set('comparisons', comparisons).set('repeated', repeated);

      if (live()) {
        chars.pointer('i', i).pointer('j', j).range(i, j);
        if (i === j) chars.mark(i, 'active');
        for (let k = 0; k < steps; k++) {
          const mismatch = !palindrome && k === steps - 1;
          chars.mark(i + k, mismatch ? 'bad' : 'active').mark(j - k, mismatch ? 'bad' : 'active');
        }
        vars.mark('comparisons', 'active');
        if (again > 0) vars.mark('repeated', 'bad');
        const piece = quote(s.slice(i, j + 1));
        const redo =
          again > 0 ? ` ${again === 1 ? 'The last comparison is' : `The last ${again} comparisons are`} exactly the check of ${quote(s.slice(i + 1, j))}, which gets checked on its own too.` : '';
        const loses = palindrome && !wins ? ` But length ${length} doesn't beat ${bestLength}, so the check bought nothing.` : '';
        let note: string;
        if (i === j) {
          note = `${piece}: a single character is always a palindrome, no comparison needed.${loses}`;
        } else if (palindrome) {
          note = `${piece} is a palindrome: ${plural(steps, 'matching pair')} from the ends inward.${redo}${loses}`;
        } else if (steps === 1) {
          note = `${piece}: s[${i}] = '${s[i]}' ≠ s[${j}] = '${s[j]}', so it isn't a palindrome.`;
        } else {
          note = `${piece}: the ends match, but s[${left}] = '${s[left]}' ≠ s[${right}] = '${s[right]}', so it isn't a palindrome.${redo}`;
        }
        yield v.frame(palindrome ? 24 : 19, note);
      }

      if (wins) {
        const previous = bestLength;
        bestStart = i;
        bestLength = length;
        for (let k = 0; k < n; k++) chars.keep(k, k >= bestStart && k < bestStart + bestLength ? 'found' : null);
        vars.set('best', quote(s.slice(bestStart, bestStart + bestLength))).set('bestLength', bestLength);
        if (live()) {
          chars.range(i, j);
          vars.mark('best', 'found');
          yield v.frame(9, `Length ${length} beats ${previous}, so remember it: bestStart = ${i}, bestLength = ${length}.`);
        }
      }
    }
  }

  const answer = s.slice(bestStart, bestStart + bestLength);
  chars.pointer('i', null).pointer('j', null).range(bestStart, bestStart + bestLength - 1);
  vars.mark('comparisons', 'active').mark('repeated', 'bad');
  const skipped = budget < 0 ? 'The animation skipped the later substrings, which follow the same pattern. ' : '';
  yield v.frame(
    13,
    `${skipped}All ${checked} substrings were checked with ${comparisons} comparisons, ${repeated} of them repeating a shorter check. The answer is ${quote(answer)}. A 10⁴-letter run of a's needs about 8·10¹⁰ comparisons.`,
  );
  return answer;
};

export default trace;
