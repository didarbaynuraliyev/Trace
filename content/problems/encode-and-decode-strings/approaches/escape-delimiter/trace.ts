import type { TraceFn } from '@viz';

const quote = (w: string) => `"${w}"`;
const span = (lo: number, hi: number) => Array.from({ length: Math.max(0, hi - lo) }, (_, k) => lo + k);

const trace: TraceFn<{ strs: string[] }> = function* ({ strs }, v) {
  const input = v.array('strs', strs.map(quote));
  const enc = v.array('encoded', [], { style: 'chars' });
  const vars = v.vars();
  const decoded = v.array('decoded', []);
  yield v.frame(3, 'encode builds one string. Inside each word every # is doubled, and each word ends with the marker #|.');

  let encoded = '';
  for (let w = 0; w < strs.length; w++) {
    const word = strs[w];
    const escaped = word.split('#').join('##');
    const from = encoded.length;
    for (const ch of escaped + '#|') enc.push(ch);
    encoded += escaped + '#|';
    enc.mark(span(from, from + escaped.length), 'active').mark(span(from + escaped.length, encoded.length), 'compare');
    input.pointer('w', w).mark(w, 'active');
    yield v.frame(
      5,
      word === ''
        ? 'The empty string has nothing to copy, so only the end marker #| is written'
        : word.includes('#')
          ? `${quote(word)} contains #, so it is written as ${quote(escaped)}, then the end marker #|`
          : `${quote(word)} has no # to double, so copy it as is, then the end marker #|`,
    );
    input.keep(w, 'done');
  }
  input.pointer('w', null);
  yield v.frame(7, strs.length === 0 ? 'No words, so the encoded string is empty' : `The whole list is now one string: ${encoded}`);

  const result: string[] = [];
  let word = '';
  let i = 0;
  let shown = false;
  vars.set('i', i).set('word', quote(word));
  if (encoded.length > 0) enc.pointer('i', 0);
  yield v.frame(
    13,
    'decode reads one character at a time. Every # from the data was doubled, so a # followed by anything else must be an end marker.',
  );

  while (i < encoded.length) {
    const c = encoded[i];
    enc.pointer('i', i);
    vars.set('i', i);
    if (c !== '#') {
      word += c;
      enc.mark(i, 'active');
      vars.set('word', quote(word)).mark('word', 'active');
      yield v.frame(17, `${quote(c)} is not #, so it is plain data. Append it to word.`);
      enc.keep(i, 'done');
      i++;
      continue;
    }

    const next = encoded[i + 1];
    enc.mark(i, 'active').mark(i + 1, 'compare');
    yield v.frame(19, `A # can mean two things, so look one character ahead: the next one is ${quote(next)}`);

    if (next === '#') {
      word += '#';
      enc.mark([i, i + 1], 'found');
      vars.set('word', quote(word)).mark('word', 'active');
      yield v.frame(
        20,
        'Two #s in a row are one escaped # from the data. Append a single # and skip both.',
        shown ? undefined : 'insight',
      );
      shown = true;
    } else {
      result.push(word);
      decoded.push(quote(word)).mark(result.length - 1, 'found');
      enc.mark([i, i + 1], 'compare');
      vars.mark('word', 'found');
      yield v.frame(
        23,
        word === ''
          ? 'A # followed by | ends a word that has no characters, so the empty string goes into the list'
          : `A # followed by | is the end marker. ${quote(word)} is complete, so it goes into the list.`,
      );
      word = '';
      vars.set('word', quote(word));
    }
    enc.keep([i, i + 1], 'done');
    i += 2;
  }

  enc.pointer('i', null);
  vars.set('i', i);
  yield v.frame(
    28,
    result.length === 0
      ? 'Nothing to read, so decode returns an empty list'
      : `i reached the end. The ${result.length} decoded strings match the original list exactly.`,
  );
  return result;
};

export default trace;
