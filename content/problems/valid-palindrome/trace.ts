import type { TraceFn } from '@viz';

const isLetterOrDigit = (c: string) => /^[A-Za-z0-9]$/.test(c);
const quote = (c: string) => (c === ' ' ? 'the space' : `'${c}'`);
const Quote = (c: string) => (c === ' ' ? 'The space' : `'${c}'`);

const trace: TraceFn<{ s: string }> = function* ({ s }, v) {
  const chars = v.array('s', s.split(''), { style: 'chars' });
  let l = 0;
  let r = s.length - 1;
  let labelled = false;
  chars.pointer('l', l).pointer('r', r);
  yield v.frame(4, 'A palindrome mirrors itself, so l starts at the first character, r at the last, and they compare pairs while walking inward.');

  while (l < r) {
    while (l < r && !isLetterOrDigit(s[l])) {
      chars.keep(l, 'muted');
      l++;
      chars.pointer('l', l);
      yield v.frame(7, `${Quote(s[l - 1])} is not a letter or digit, so it can't affect the answer. l steps over it.`);
    }
    while (l < r && !isLetterOrDigit(s[r])) {
      chars.keep(r, 'muted');
      r--;
      chars.pointer('r', r);
      yield v.frame(10, `${Quote(s[r + 1])} is not a letter or digit, so it can't affect the answer. r steps over it.`);
    }

    const label = labelled ? undefined : 'insight';
    labelled = true;
    if (s[l].toLowerCase() !== s[r].toLowerCase()) {
      chars.keep([l, r], 'bad');
      yield v.frame(13, `${Quote(s[l])} and ${quote(s[r])} differ even ignoring case. The mirror is broken, so this is not a palindrome.`, label);
      return false;
    }
    if (l === r) {
      chars.keep(l, isLetterOrDigit(s[l]) ? 'found' : 'muted');
      yield v.frame(12, `l and r meet on ${quote(s[l])}. A middle character has no partner, so it can't break the symmetry.`, label);
    } else {
      chars.keep([l, r], 'found');
      const how = s[l] === s[r] ? `${Quote(s[l])} matches ${quote(s[r])}` : `${Quote(s[l])} and ${quote(s[r])} match once case is ignored`;
      yield v.frame(12, `${how}, so this mirrored pair is fine.`, label);
    }

    l++;
    r--;
    chars.pointer('l', l).pointer('r', r);
    const next = l < r ? 'This pair is settled. Step both pointers inward to the next pair.'
      : l === r ? `Both pointers sit on the middle character ${quote(s[l])}, which needs no partner.`
        : 'The pointers crossed, so every pair has been checked.';
    yield v.frame(16, next);
  }

  for (let k = 0; k < s.length; k++) chars.keep(k, isLetterOrDigit(s[k]) ? 'found' : 'muted');
  yield v.frame(18, 'Every mirrored pair of letters and digits matched, so the string is a palindrome.', 'aha');
  return true;
};

export default trace;
