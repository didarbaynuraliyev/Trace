import type { TraceFn } from '@viz';

const quote = (w: string) => `"${w}"`;

const trace: TraceFn<{ s: string; t: string }> = function* ({ s, t }, v) {
  v.array('s', s.split(''), { style: 'chars' });
  v.array('t', t.split(''), { style: 'chars' });

  if (s.length !== t.length) {
    yield v.frame(3, `s has ${s.length} letters but t has ${t.length}. Rearranging can't change the length.`);
    yield v.frame(4, 'Different lengths can never be anagrams, so return false');
    return false;
  }
  yield v.frame(3, `Both have ${s.length} letters, so the lengths can't rule it out. The letters themselves have to be compared.`);

  const a = v.array('a  (letters of s)', s.split(''), { style: 'chars' });
  yield v.frame(6, 'Strings are immutable, so copy the letters of s into a char array that can be rearranged.');
  const b = v.array('b  (letters of t)', t.split(''), { style: 'chars' });
  yield v.frame(7, 'Do the same for t.');

  const sa = s.split('').sort();
  a.setAll(sa);
  yield v.frame(8, `Sorted, the letters of s read ${quote(sa.join(''))}. Every rearrangement of s sorts to exactly this.`);

  const sb = t.split('').sort();
  b.setAll(sb);
  yield v.frame(9, `Sorted, t reads ${quote(sb.join(''))}. If t is an anagram of s, the two rows are now identical.`);

  for (let i = 0; i < sa.length; i++) {
    a.pointer('i', i);
    b.pointer('i', i);
    if (sa[i] !== sb[i]) {
      a.keep(i, 'bad');
      b.keep(i, 'bad');
      yield v.frame(
        10,
        `Position ${i}: '${sa[i]}' vs '${sb[i]}'. The sorted spellings differ, so some letter count differs. Return false.`,
        'aha',
      );
      return false;
    }
    a.mark(i, 'active');
    b.mark(i, 'compare');
    yield v.frame(
      10,
      i === 0
        ? `Arrays.equals walks both rows together and stops at the first difference. Position 0: both '${sa[i]}'.`
        : `Position ${i}: both '${sa[i]}'`,
    );
    a.keep(i, 'done');
    b.keep(i, 'done');
  }

  a.pointer('i', null).keep(sa.map((_, i) => i), 'found');
  b.pointer('i', null).keep(sb.map((_, i) => i), 'found');
  yield v.frame(10, 'Every position matches, so both strings use the same letters the same number of times. Return true.');
  return true;
};

export default trace;
