import type { TraceFn } from '@viz';

const LIMIT = 1500;
const KEYS = ['', '', 'abc', 'def', 'ghi', 'jkl', 'mno', 'pqrs', 'tuv', 'wxyz'];

const trace: TraceFn<{ digits: string }> = function* ({ digits }, v) {
  const chars = v.array('digits', digits.split(''), { style: 'chars' });
  const keypad = v.map('keypad  (digit → letters)');
  const vars = v.vars();
  const queue = v.queue('queue');
  for (const d of digits) if (!keypad.has(d)) keypad.set(d, KEYS[Number(d)]);

  let frames = 0;
  const emit = (line: number, note: string) => {
    if (frames >= LIMIT) return null;
    frames++;
    return v.frame(line, note);
  };

  if (!digits.length) {
    const f = emit(5, 'There are no digits, so there is nothing to type.');
    if (f) yield f;
    yield v.frame(6, 'Return the empty list.');
    return [];
  }

  const items: string[] = [''];
  let built = 0;
  let thrown = 0;
  let lastLevel = 0;
  let shownCopy = false;
  let shownThrow = false;
  vars.set('index', 0).set('strings built', 0).set('prefixes thrown away', 0).set('queue size', 1);
  queue.push('""');
  const start = emit(9, 'Start the queue with the empty prefix. Each round will replace every prefix in it by the prefix plus each letter of the next digit.');
  if (start) yield start;

  for (let index = 0; index < digits.length; index++) {
    const d = digits[index];
    const letters = KEYS[Number(d)];
    vars.set('index', index);
    if (index === digits.length - 1) lastLevel = items.length;
    chars.pointer('index', index).mark(index, 'active');
    keypad.mark(d, 'active');
    const round = emit(
      11,
      `Digit ${d} offers "${letters}". The queue holds ${items.length} prefix${items.length === 1 ? '' : 'es'} of length ${index}, and each one becomes ${letters.length} strings of length ${index + 1}.`,
    );
    if (round) yield round;

    for (let size = items.length; size > 0; size--) {
      const prefix = items.shift() as string;
      queue.shift();
      if (index > 0) thrown++;
      vars.set('prefixes thrown away', thrown).set('queue size', items.length);
      if (index > 0) vars.mark('prefixes thrown away', 'bad');
      chars.pointer('index', index);
      const taken = emit(
        13,
        index === 0
          ? 'Take the empty prefix off the front of the queue.'
          : shownThrow
            ? `Take "${prefix}" off the front: another prefix that only lives until it is extended.`
            : `Take "${prefix}" off the front. It was built as a String of its own only to be extended, and it is garbage once its ${letters.length} extensions exist.`,
      );
      if (index > 0) shownThrow = true;
      if (taken) yield taken;
      for (let k = 0; k < letters.length; k++) {
        const word = prefix + letters[k];
        items.push(word);
        queue.push(word);
        built++;
        vars.set('strings built', built).set('queue size', items.length).mark('strings built', 'active');
        queue.mark(items.length - 1, 'active');
        const final = index === digits.length - 1;
        const note = !shownCopy && index > 0
          ? `prefix + '${letters[k]}' builds a brand-new String "${word}", copying all ${word.length} characters. Backtracking would append one letter to its single builder instead.`
          : `"${prefix}" + '${letters[k]}' → "${word}"${final ? ', a complete string' : ', another prefix'}. Add it to the back.`;
        if (index > 0) shownCopy = true;
        const f = emit(15, note);
        if (f) yield f;
      }
    }
  }

  chars.pointer('index', null);
  for (let k = 0; k < items.length; k++) queue.mark(k, 'found');
  const prefixes = built - items.length;
  vars.mark('strings built', 'done');
  const skipped = frames >= LIMIT ? 'The animation skipped the later steps, which repeat the same pattern. ' : '';
  yield v.frame(
    19,
    prefixes
      ? `${skipped}The queue now holds the ${items.length} answers. On the way it built ${built} strings, ${prefixes} of them prefixes that were thrown away, and before the last digit it held all ${lastLevel} prefixes of length ${digits.length - 1} at once. Backtracking builds only the ${items.length} answers, from one builder of at most ${digits.length} letters.`
      : `${skipped}The queue holds the ${items.length} answers. With a single digit no prefix had to be built and thrown away.`,
  );
  return [...items];
};

export default trace;
