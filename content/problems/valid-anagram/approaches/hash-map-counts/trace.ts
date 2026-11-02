import type { TraceFn } from '@viz';

const trace: TraceFn<{ s: string; t: string }> = function* ({ s, t }, v) {
  const sArr = v.array('s', s.split(''), { style: 'chars' });
  const tArr = v.array('t', t.split(''), { style: 'chars' });

  if (s.length !== t.length) {
    yield v.frame(3, `s has ${s.length} letters but t has ${t.length}. Rearranging can't change the length.`);
    yield v.frame(4, 'Different lengths can never be anagrams, so return false');
    return false;
  }

  const count = v.map('count  (letter → count)');
  const counts = new Map<string, number>();
  yield v.frame(
    6,
    `Both have ${s.length} letters. The map starts empty and gets one entry per distinct letter, whatever the alphabet is.`,
  );

  for (let i = 0; i < s.length; i++) {
    const c = s[i];
    const value = (counts.get(c) ?? 0) + 1;
    counts.set(c, value);
    count.set(c, value).mark(c, 'active');
    sArr.pointer('c', i).mark(i, 'active');
    yield v.frame(
      8,
      value === 1
        ? `'${c}' is not in the map yet, so merge stores ${c} → 1`
        : `'${c}' is already in the map, so merge adds 1: ${c} → ${value}`,
    );
    sArr.keep(i, 'done');
  }
  sArr.pointer('c', null);
  yield v.frame(
    10,
    `The map is now the letter stock of s, with ${counts.size} distinct letters. t is an anagram only if it uses up exactly this stock.`,
  );

  for (let i = 0; i < t.length; i++) {
    const c = t[i];
    const left = (counts.get(c) ?? 0) - 1;
    tArr.pointer('c', i);
    if (left < 0) {
      if (counts.has(c)) count.keep(c, 'bad');
      tArr.keep(i, 'bad');
      yield v.frame(
        12,
        counts.has(c)
          ? `'${c}' is already down to 0, so left = ${left}: t needs more '${c}' than s has`
          : `'${c}' is not in the map at all, so getOrDefault gives 0 and left = -1`,
        'aha',
      );
      yield v.frame(13, 'So t cannot be built from the letters of s. Return false.');
      return false;
    }
    counts.set(c, left);
    count.set(c, left).mark(c, 'active');
    tArr.mark(i, 'active');
    yield v.frame(15, `t spends one '${c}', so ${c} → ${left}, which is still not negative`);
    tArr.keep(i, 'done');
  }

  tArr.pointer('c', null);
  for (const c of counts.keys()) count.keep(c, 'found');
  yield v.frame(17, 'No count went below 0 and the lengths match, so every count is back to exactly 0. Return true.');
  return true;
};

export default trace;
