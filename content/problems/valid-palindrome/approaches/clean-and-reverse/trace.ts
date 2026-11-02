import type { TraceFn } from '@viz';

const isLetterOrDigit = (c: string) => /^[A-Za-z0-9]$/.test(c);
const quote = (c: string) => (c === ' ' ? 'the space' : `'${c}'`);
const Quote = (c: string) => (c === ' ' ? 'The space' : `'${c}'`);

const trace: TraceFn<{ s: string }> = function* ({ s }, v) {
  const chars = v.array('s', s.split(''), { style: 'chars' });
  const cleaned = v.array('cleaned  (StringBuilder)', [], { style: 'chars' });
  yield v.frame(3, 'Build a cleaned copy first: only letters and digits, all in lowercase. Then compare that copy with its reverse.');

  const built: string[] = [];
  let explainedKeep = false;
  let explainedSkip = false;
  for (let i = 0; i < s.length; i++) {
    const ch = s[i];
    chars.pointer('i', i).mark(i, 'active');
    if (isLetterOrDigit(ch)) {
      const low = ch.toLowerCase();
      built.push(low);
      cleaned.push(low).mark(built.length - 1, 'active');
      chars.keep(i, 'done');
      const kind = /[0-9]/.test(ch) ? 'digit' : 'letter';
      yield v.frame(
        7,
        ch !== low
          ? `'${ch}' is a letter, so append it in lowercase as '${low}'`
          : explainedKeep
            ? `Append '${ch}'`
            : `'${ch}' is a ${kind}, so append it to the copy`,
      );
      explainedKeep ||= ch === low;
    } else {
      chars.keep(i, 'muted');
      yield v.frame(6, explainedSkip ? `Skip ${quote(ch)}` : `${Quote(ch)} is not a letter or digit, so it stays out of the copy`);
      explainedSkip = true;
    }
  }
  chars.pointer('i', null);

  const forward = v.array('forward', built, { style: 'chars' });
  yield v.frame(
    10,
    built.length === 0
      ? 'Nothing was kept, so forward is the empty string.'
      : `forward = "${built.join('')}": a new string of ${built.length} characters, copied out of the builder.`,
  );

  const reversed = [...built].reverse();
  cleaned.setAll(reversed);
  const backward = v.array('backward', reversed, { style: 'chars' });
  yield v.frame(
    11,
    `reverse() flips the builder in place and toString() copies it again: backward = "${reversed.join('')}". That's a second copy of up to n characters.`,
  );

  for (let k = 0; k < built.length; k++) {
    forward.pointer('k', k);
    backward.pointer('k', k);
    if (built[k] !== reversed[k]) {
      forward.keep(k, 'bad');
      backward.keep(k, 'bad');
      yield v.frame(
        12,
        `Position ${k}: '${built[k]}' vs '${reversed[k]}'. The text and its reverse differ, so it is not a palindrome.`,
        'aha',
      );
      return false;
    }
    forward.keep(k, 'found');
    backward.keep(k, 'found');
    yield v.frame(12, `Position ${k}: '${built[k]}' matches '${reversed[k]}'`);
  }

  forward.pointer('k', null);
  backward.pointer('k', null);
  yield v.frame(
    12,
    built.length === 0
      ? 'Both copies are empty, and the empty string equals its reverse: return true.'
      : `All ${built.length} positions match, so the cleaned text reads the same in both directions: return true. Each half was compared twice; two pointers would compare ${Math.floor(built.length / 2)} pairs.`,
    'aha',
  );
  return true;
};

export default trace;
