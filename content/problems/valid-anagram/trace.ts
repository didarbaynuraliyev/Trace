import type { TraceFn } from '@viz';

const letters = 'abcdefghijklmnopqrstuvwxyz'.split('');

const trace: TraceFn<{ s: string; t: string }> = function* ({ s, t }, v) {
  const sArr = v.array('s', s.split(''), { style: 'chars' });
  const tArr = v.array('t', t.split(''), { style: 'chars' });

  if (s.length !== t.length) {
    yield v.frame(3, `s has ${s.length} letters but t has ${t.length}. Rearranging can't change the length.`);
    yield v.frame(4, 'Different lengths can never be anagrams, so return false');
    return false;
  }

  const count = v.grid('count', [letters.map(() => 0)], { rowLabels: ['count'], colLabels: letters });
  const at = (ch: string) => ch.charCodeAt(0) - 97;
  yield v.frame(6, `Both have ${s.length} letters. Keep one counter per letter a–z, all starting at 0.`);

  for (let i = 0; i < s.length; i++) {
    const k = at(s[i]);
    const value = (count.get(0, k) as number) + 1;
    count.set(0, k, value).mark(0, k, 'active');
    sArr.pointer('c', i).mark(i, 'active');
    yield v.frame(8, `s supplies one more '${s[i]}', so count['${s[i]}'] becomes ${value}`);
    sArr.keep(i, 'done');
  }
  sArr.pointer('c', null);
  yield v.frame(
    10,
    `count is now the letter stock of s. The order is gone; t is an anagram only if it uses up exactly this stock.`,
    'insight',
  );

  for (let i = 0; i < t.length; i++) {
    const k = at(t[i]);
    const value = (count.get(0, k) as number) - 1;
    count.set(0, k, value);
    tArr.pointer('c', i);
    if (value < 0) {
      count.keep(0, k, 'bad');
      tArr.keep(i, 'bad');
      yield v.frame(12, `count['${t[i]}'] fell to ${value}: t needs more '${t[i]}' than s has`, 'aha');
      yield v.frame(13, 'So t cannot be built from the letters of s. Return false.');
      return false;
    }
    count.mark(0, k, 'active');
    tArr.mark(i, 'active');
    yield v.frame(11, `t spends one '${t[i]}', leaving count['${t[i]}'] = ${value}, which is still not negative`);
    tArr.keep(i, 'done');
  }

  tArr.pointer('c', null);
  for (const ch of new Set(s)) count.keep(0, at(ch), 'found');
  yield v.frame(
    16,
    'No counter went negative, and the lengths match, so every counter is back to exactly 0. Return true.',
  );
  return true;
};

export default trace;
