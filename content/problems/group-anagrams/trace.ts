import type { TraceFn } from '@viz';

const quote = (w: string) => `"${w}"`;

const trace: TraceFn<{ strs: string[] }> = function* ({ strs }, v) {
  const arr = v.array('strs', strs);
  const letters = v.array('letters', [], { style: 'chars' });
  const vars = v.vars();
  const groups = v.map('groups  (sorted key → words)');
  const result = new Map<string, string[]>();
  const members = new Map<string, number[]>();
  let shown = false;
  yield v.frame(3, 'Every group of anagrams will live in this map under one shared key.');

  for (let i = 0; i < strs.length; i++) {
    const word = strs[i];
    while (letters.length > 0) letters.pop();
    for (const ch of word) letters.push(ch);
    arr.pointer('i', i).mark(i, 'active');
    vars.set('word', quote(word)).set('key', '');
    yield v.frame(5, word === '' ? 'The empty string has no letters at all' : `Take the letters of ${quote(word)}`);

    const sorted = word.split('').sort();
    sorted.forEach((ch, k) => letters.set(k, ch));
    const key = sorted.join('');
    vars.set('key', quote(key)).mark('key', 'active');
    arr.mark(i, 'active');
    yield v.frame(
      7,
      word === ''
        ? 'Its key is the empty string, which every other empty string shares'
        : `Sorted, they read ${quote(key)}. Any rearrangement of these letters sorts to the same key.`,
    );

    const existed = result.has(key);
    const group = result.get(key) ?? [];
    const ids = members.get(key) ?? [];
    group.push(word);
    ids.push(i);
    result.set(key, group);
    members.set(key, ids);
    groups.set(key, group);
    arr.keep(i, 'done');
    if (existed) {
      groups.mark(key, 'found');
      arr.mark(ids, 'found');
      yield v.frame(
        8,
        `The key ${quote(key)} already has a group, so ${quote(word)} joins it: they must be anagrams`,
        shown ? undefined : 'insight',
      );
      shown = true;
    } else {
      groups.mark(key, 'active');
      yield v.frame(8, `No group has the key ${quote(key)} yet, so ${quote(word)} starts a new one`);
    }
  }

  arr.pointer('i', null);
  yield v.frame(10, `Every word is filed. Return the ${result.size} lists stored in the map.`);
  return [...result.values()];
};

export default trace;
