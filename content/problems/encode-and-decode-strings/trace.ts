import type { TraceFn } from '@viz';

const quote = (w: string) => `"${w}"`;
const span = (lo: number, hi: number) => Array.from({ length: Math.max(0, hi - lo) }, (_, k) => lo + k);

const trace: TraceFn<{ strs: string[] }> = function* ({ strs }, v) {
  const input = v.array('strs', strs.map(quote));
  const enc = v.array('encoded', [], { style: 'chars' });
  const vars = v.vars();
  const decoded = v.array('decoded', []);
  yield v.frame(3, 'encode builds one string. Every word will be preceded by its length and a # marker.');

  let encoded = '';
  for (let w = 0; w < strs.length; w++) {
    const word = strs[w];
    const header = `${word.length}#`;
    const from = encoded.length;
    for (const ch of header + word) enc.push(ch);
    encoded += header + word;
    enc.mark(span(from, from + header.length), 'compare').mark(span(from + header.length, encoded.length), 'active');
    input.pointer('w', w).mark(w, 'active');
    yield v.frame(
      5,
      word === ''
        ? 'Write 0# for the empty string: the length alone says there is nothing to read'
        : `Write the length ${word.length}, a #, then ${quote(word)} itself`,
    );
    input.keep(w, 'done');
  }
  input.pointer('w', null);
  yield v.frame(7, strs.length === 0 ? 'No words, so the encoded string is empty' : `The whole list is now one string: ${encoded}`);

  const result: string[] = [];
  let i = 0;
  let shown = false;
  vars.set('i', i);
  if (encoded.length > 0) enc.pointer('i', 0);
  yield v.frame(12, 'decode sees only this string. It reads from the left with an index i.');

  while (i < encoded.length) {
    const hash = encoded.indexOf('#', i);
    const digits = span(i, hash);
    enc.pointer('i', i).pointer('hash', hash).mark(digits, 'compare').mark(hash, 'active');
    vars.set('i', i).set('hash', hash);
    yield v.frame(14, `The first # at or after i = ${i} is at index ${hash}. A length is only digits, so this # ends it.`);

    const length = Number(encoded.slice(i, hash));
    vars.set('length', length).mark('length', 'active');
    enc.mark(digits, 'compare');
    yield v.frame(15, `The digits "${encoded.slice(i, hash)}" say the next word has exactly ${length} characters`);

    const start = hash + 1;
    const word = encoded.slice(start, start + length);
    result.push(word);
    decoded.push(quote(word)).mark(result.length - 1, 'found');
    vars.set('start', start);
    if (length > 0) enc.range(start, start + length - 1).mark(span(start, start + length), 'found');
    const special = word.includes('#') || /\d/.test(word);
    const note =
      length === 0
        ? 'Length 0: the word is the empty string. Nothing to copy, i moves past the #.'
        : word.includes('#')
          ? `Copy the ${length} characters after the #: ${quote(word)}. They are never searched, so the # inside is just data.`
          : /\d/.test(word)
            ? `Copy the ${length} characters after the #: ${quote(word)}. Its digits are data too, lengths are only read at i.`
            : `Copy the ${length} characters after the #: ${quote(word)}, then jump i past them`;
    yield v.frame(17, note, special && !shown ? 'insight' : undefined);
    if (special) shown = true;

    enc.keep(span(i, start + length), 'done').range(null);
    i = start + length;
  }

  enc.pointer('i', null).pointer('hash', null);
  yield v.frame(
    20,
    result.length === 0
      ? 'Nothing to read, so decode returns an empty list'
      : `i reached the end. The ${result.length} decoded strings match the original list exactly.`,
  );
  return result;
};

export default trace;
