import type { TraceFn } from '@viz';

const letters = 'abcdefghijklmnopqrstuvwxyz'.split('');
const quote = (w: string) => `"${w}"`;

const trace: TraceFn<{ strs: string[] }> = function* ({ strs }, v) {
  const arr = v.array('strs', strs);
  const count = v.grid('count', [letters.map(() => 0)], { rowLabels: ['count'], colLabels: letters });
  const vars = v.vars();
  const groups = v.map('groups  (count key → words)');
  const result = new Map<string, string[]>();
  const members = new Map<string, number[]>();
  let counted = false;
  let keyed = false;
  let shown = false;
  yield v.frame(3, 'Every group of anagrams will live in this map under one shared key.');

  for (let i = 0; i < strs.length; i++) {
    const word = strs[i];
    const counts = letters.map(() => 0);
    letters.forEach((_, k) => count.set(0, k, 0));
    arr.pointer('i', i).mark(i, 'active');
    vars.set('word', quote(word)).set('key', quote(''));
    yield v.frame(
      5,
      word === ''
        ? 'The empty string has no letters, so all 26 counters stay at 0'
        : `Fresh counters for ${quote(word)}: one per letter a–z, all at 0`,
    );

    for (const ch of word) {
      const k = ch.charCodeAt(0) - 97;
      counts[k]++;
      count.set(0, k, counts[k]).mark(0, k, 'active');
      arr.mark(i, 'active');
      yield v.frame(
        7,
        counted
          ? `count['${ch}'] becomes ${counts[k]}`
          : `count['${ch}'] becomes ${counts[k]}. Counting forgets where each letter stood, which is exactly what anagrams ignore.`,
      );
      counted = true;
    }

    let key = '';
    for (let k = 0; k < 26; k++) {
      if (counts[k] === 0) continue;
      const part = letters[k] + counts[k];
      key += part;
      count.mark(0, k, 'active');
      vars.set('key', quote(key)).mark('key', 'active');
      arr.mark(i, 'active');
      yield v.frame(
        12,
        keyed
          ? `count['${letters[k]}'] = ${counts[k]}, so append "${part}"`
          : `Read the counters from a to z and write each nonzero one as letter + count. count['${letters[k]}'] = ${counts[k]} gives "${part}".`,
      );
      keyed = true;
    }
    if (word === '') {
      vars.mark('key', 'active');
      arr.mark(i, 'active');
      yield v.frame(10, 'All 26 counters are 0, so nothing is appended and the key is the empty string');
    }

    const existed = result.has(key);
    const group = result.get(key) ?? [];
    const ids = members.get(key) ?? [];
    group.push(word);
    ids.push(i);
    result.set(key, group);
    members.set(key, ids);
    groups.set(key, [...group]);
    arr.keep(i, 'done');
    if (existed) {
      groups.mark(key, 'found');
      arr.mark(ids, 'found');
      const insight: boolean = !shown;
      yield v.frame(
        15,
        `The key ${quote(key)} already has a group, so ${quote(word)} joins it: equal letter counts mean they are anagrams`,
        insight ? 'insight' : undefined,
      );
      shown = true;
    } else {
      const lettersOf = (k: string) => k.replace(/[0-9]/g, '');
      const lookalike = [...result.keys()].find((other) => other !== key && lettersOf(other) === lettersOf(key));
      groups.mark(key, 'active');
      if (lookalike !== undefined) groups.mark(lookalike, 'compare');
      yield v.frame(
        15,
        lookalike === undefined
          ? `No group has the key ${quote(key)} yet, so ${quote(word)} starts a new one`
          : `${quote(lookalike)} has the same letters but different counts, so ${quote(word)} starts a new group under ${quote(key)}`,
      );
    }
  }

  arr.pointer('i', null);
  yield v.frame(17, `Every word is filed. Return the ${result.size} lists stored in the map.`);
  return [...result.values()];
};

export default trace;
