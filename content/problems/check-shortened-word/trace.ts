import type { TraceFn } from '@viz';

const isDigit = (c: string) => c >= '0' && c <= '9';
const span = (from: number, to: number) => Array.from({ length: Math.max(0, to - from) }, (_, k) => from + k);

const trace: TraceFn<{ word: string; shortened: string }> = function* ({ word, shortened }, v) {
  const short = v.array('shortened', shortened.split(''), { style: 'chars' });
  const letters = v.array('word', word.split(''), { style: 'chars' });
  const vars = v.vars();
  let w = 0;
  let s = 0;
  let labelled = false;

  vars.set('w', 0).set('s', 0).set('letters left', word.length);
  short.pointer('s', 0);
  letters.pointer('w', 0);
  yield v.frame(4, 's reads the shortened form and w marks the next letter of the word that still has to be covered.');

  while (s < shortened.length) {
    const c = shortened[s];
    short.pointer('s', s).mark(s, 'active');
    letters.pointer('w', w < word.length ? w : null);
    if (!isDigit(c)) {
      if (w === word.length || word[w] !== c) {
        short.keep(s, 'bad');
        if (w < word.length) letters.keep(w, 'bad');
        yield v.frame(9, w === word.length ? `'${c}' needs one more letter, but the word is already used up.` : `'${c}' must equal word[${w}] = '${word[w]}', and it doesn't. Return false.`);
        return false;
      }
      short.keep(s, 'found');
      letters.keep(w, 'found');
      w++;
      s++;
      vars.set('w', w).set('s', s).set('letters left', word.length - w);
      yield v.frame(11, `'${c}' matches word[${w - 1}]. Move both pointers one step.`);
      continue;
    }
    if (c === '0') {
      short.keep(s, 'bad');
      yield v.frame(16, 'A number starts with 0 here. Runs are never empty and never written with a leading zero, so return false.');
      return false;
    }

    const start = s;
    let run = 0;
    vars.set('run', 0);
    while (s < shortened.length && isDigit(shortened[s])) {
      run = run * 10 + (shortened.charCodeAt(s) - 48);
      short.pointer('s', s).range(start, s).mark(s, 'active');
      vars.set('run', run).mark('run', 'active');
      if (run > word.length - w) {
        short.keep(span(start, s + 1), 'bad');
        vars.mark('run', 'bad');
        yield v.frame(22, `run is already ${run}, but only ${word.length - w} letter${word.length - w === 1 ? ' is' : 's are'} left. More digits only make it bigger, so stop reading and return false.`);
        return false;
      }
      yield v.frame(20, s === start ? `Digit ${shortened[s]} starts a number: run = ${run}.` : `Digit ${shortened[s]} belongs to the same number: run = ${run}.`);
      s++;
    }

    letters.keep(span(w, w + run), 'muted');
    short.keep(span(start, s), 'found').range(null);
    w += run;
    vars.set('w', w).set('s', s).set('letters left', word.length - w);
    letters.pointer('w', w < word.length ? w : null);
    const insight: boolean = !labelled;
    labelled = true;
    yield v.frame(26, `The number ${run} stands for ${run} letter${run === 1 ? '' : 's'}, whatever they are. Jump w over them without looking: w = ${w}.`, insight ? 'insight' : undefined);
  }

  const done = w === word.length;
  short.pointer('s', null);
  letters.pointer('w', null);
  if (!done) letters.keep(span(w, word.length), 'bad');
  yield v.frame(
    28,
    done
      ? 'The shortened form is used up exactly at the end of the word: it describes the word. Return true.'
      : `The shortened form is used up, but ${word.length - w} letter${word.length - w === 1 ? ' is' : 's are'} still uncovered. Return false.`,
    'aha',
  );
  return done;
};

export default trace;
