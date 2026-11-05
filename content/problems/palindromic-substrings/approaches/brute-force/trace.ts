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
  let count = 0;
  let checked = 0;
  let comparisons = 0;
  let repeated = 0;
  vars.set('count', 0).set('substrings checked', 0).set('comparisons', 0).set('repeated', 0);
  yield v.frame(
    4,
    'Try every substring s[i..j] and check it on its own, from both ends inward. Every one that reads the same both ways adds 1 to count.',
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
      if (palindrome) count++;
      vars.set('count', count).set('substrings checked', checked).set('comparisons', comparisons).set('repeated', repeated);

      if (!live()) continue;
      chars.pointer('i', i).pointer('j', j).range(i, j);
      if (i === j) chars.mark(i, 'found');
      for (let k = 0; k < steps; k++) {
        const mark = !palindrome && k === steps - 1 ? 'bad' : palindrome ? 'found' : 'active';
        chars.mark(i + k, mark).mark(j - k, mark);
      }
      vars.mark('comparisons', 'active');
      if (palindrome) vars.mark('count', 'found');
      if (again > 0) vars.mark('repeated', 'bad');
      const piece = quote(s.slice(i, j + 1));
      const redo =
        again > 0
          ? ` ${again === 1 ? 'The last comparison is' : `The last ${again} comparisons are`} exactly the check of ${quote(s.slice(i + 1, j))}, which gets checked on its own too.`
          : '';
      let note: string;
      if (i === j) {
        note = `${piece}: a single letter is always a palindrome, no comparison needed. count = ${count}.`;
      } else if (palindrome) {
        note = `${piece} is a palindrome: ${plural(steps, 'matching pair')} from the ends inward. count = ${count}.${redo}`;
      } else if (steps === 1) {
        note = `${piece}: s[${i}] = '${s[i]}' ≠ s[${j}] = '${s[j]}', so it isn't a palindrome.`;
      } else {
        note = `${piece}: the ends match, but s[${left}] = '${s[left]}' ≠ s[${right}] = '${s[right]}', so it isn't a palindrome.${redo}`;
      }
      yield v.frame(palindrome ? 7 : 17, note);
    }
  }

  chars.pointer('i', null).pointer('j', null).range(null);
  vars.mark('count', 'found').mark('comparisons', 'active').mark('repeated', 'bad');
  const skipped = budget < 0 ? 'The animation skipped the later substrings, which follow the same pattern. ' : '';
  yield v.frame(
    11,
    `${skipped}All ${checked} substrings were checked with ${comparisons} comparisons, ${repeated} of them repeating a shorter check: count = ${count}. On 10⁴ copies of one letter every check runs to the middle, about 8·10¹⁰ comparisons.`,
  );
  return count;
};

export default trace;
