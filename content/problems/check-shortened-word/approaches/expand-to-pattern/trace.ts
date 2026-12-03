import type { TraceFn } from '@viz';

const isDigit = (c: string) => c >= '0' && c <= '9';
const span = (from: number, to: number) => Array.from({ length: Math.max(0, to - from) }, (_, k) => from + k);

const trace: TraceFn<{ word: string; shortened: string }> = function* ({ word, shortened }, v) {
  const short = v.array('shortened', shortened.split(''), { style: 'chars' });
  const pattern = v.array('pattern  (? = any letter)', [], { style: 'chars' });
  const letters = v.array('word', word.split(''), { style: 'chars' });
  const vars = v.vars();
  const drawn: string[] = [];
  const drawLimit = word.length + 1;
  let built = 0;
  let s = 0;

  const append = (c: string, count: number) => {
    const from = drawn.length;
    for (let k = 0; k < count && drawn.length < drawLimit; k++) {
      drawn.push(c);
      pattern.push(c);
    }
    built += count;
    pattern.mark(span(from, drawn.length), 'active');
  };

  vars.set('pattern length', 0);
  yield v.frame(3, 'First write the shortened form out in full: letters are copied, and a run of k letters becomes k wildcards. Compare only at the end.');

  while (s < shortened.length) {
    const c = shortened[s];
    short.pointer('s', s).mark(s, 'active');
    if (!isDigit(c)) {
      append(c, 1);
      s++;
      vars.set('pattern length', built).mark('pattern length', 'active');
      yield v.frame(8, `'${c}' is a letter: copy it into the pattern.`);
      continue;
    }
    if (c === '0') {
      short.keep(s, 'bad');
      yield v.frame(13, 'A number starts with 0, which is never allowed. Return false.');
      return false;
    }
    const start = s;
    let run = 0;
    while (s < shortened.length && isDigit(shortened[s])) {
      run = Math.min(run * 10 + (shortened.charCodeAt(s) - 48), word.length + 1);
      s++;
    }
    short.range(start, s - 1).pointer('s', s - 1);
    vars.set('run', run);
    const capped = run === word.length + 1 ? ', capped at word.length + 1 because a longer run can never fit' : '';
    yield v.frame(17, `Read the whole number "${shortened.slice(start, s)}": run = ${run}${capped}.`);
    append('?', run);
    short.range(null);
    vars.set('pattern length', built).mark('pattern length', 'bad');
    const hidden = built > drawLimit ? ` Only the first ${drawLimit} are drawn.` : '';
    yield v.frame(20, `Append ${run} wildcard${run === 1 ? '' : 's'}. The pattern is now ${built} characters long: it grows with the numbers, not with the input.${hidden}`);
  }

  short.pointer('s', null);
  if (built !== word.length) {
    vars.mark('pattern length', 'bad');
    yield v.frame(27, `The pattern has ${built} characters but the word has ${word.length}, so they can't line up. Return false.`, 'aha');
    return false;
  }
  vars.mark('pattern length', 'found');
  yield v.frame(26, `Pattern and word both have ${built} characters. Now compare them position by position.`);
  for (let i = 0; i < word.length; i++) {
    const expected = drawn[i];
    pattern.pointer('i', i).mark(i, 'active');
    letters.pointer('i', i).mark(i, 'compare');
    if (expected !== '?' && expected !== word[i]) {
      pattern.keep(i, 'bad');
      letters.keep(i, 'bad');
      yield v.frame(32, `Pattern '${expected}' vs word '${word[i]}': a fixed letter differs. Return false.`, 'aha');
      return false;
    }
    letters.keep(i, 'found');
    yield v.frame(31, expected === '?' ? `A wildcard accepts '${word[i]}'.` : `'${expected}' equals '${word[i]}'.`);
  }
  pattern.pointer('i', null);
  letters.pointer('i', null);
  yield v.frame(35, `All ${word.length} positions agree, so the shortened form describes the word. The pattern took ${built} characters of extra memory to get here.`, 'aha');
  return true;
};

export default trace;
