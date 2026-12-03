import type { TraceFn } from '@viz';

const trace: TraceFn<{ text: string }> = function* ({ text }, v) {
  const chars = v.array('text', text.split(''), { style: 'chars' });
  const counting = v.vars('first pass: count');
  const building = v.vars('second pass: build');
  const result = v.array('result', [], { style: 'chars' });

  let openers = 0;
  let unclosed = 0;
  counting.set('openers', 0).set('unclosed', 0);
  yield v.frame(27, "First pass: delete nothing yet. Count every '(' and how many of them are still open at the end.");

  for (let i = 0; i < text.length; i++) {
    const c = text[i];
    if (c === '(') {
      openers++;
      unclosed++;
      chars.pointer('i', i).mark(i, 'active');
      counting.set('openers', openers).set('unclosed', unclosed).mark('unclosed', 'active');
      yield v.frame(32, `'(' at ${i} opens a pair: openers = ${openers}, unclosed = ${unclosed}.`);
    } else if (c === ')' && unclosed > 0) {
      unclosed--;
      chars.pointer('i', i).mark(i, 'found');
      counting.set('unclosed', unclosed).mark('unclosed', 'active');
      yield v.frame(34, `')' at ${i} closes one of the open '(', so unclosed drops to ${unclosed}.`);
    } else if (c === ')') {
      chars.pointer('i', i).keep(i, 'bad');
      yield v.frame(33, `')' at ${i} arrives while nothing is open. No deletion can give it a partner, so it is stray. Leave unclosed at 0.`);
    }
  }

  const toKeep = openers - unclosed;
  chars.pointer('i', null);
  counting.mark('unclosed', unclosed > 0 ? 'bad' : 'found');
  const surplus = unclosed === 1 ? '1 of them is' : `${unclosed} of them are`;
  const dropLast = unclosed === 1 ? "Drop the last one, which has the fewest ')' after it" : `Drop the last ${unclosed}, which have the fewest ')' after them`;
  yield v.frame(
    37,
    unclosed === 0
      ? `${openers} '(' in all and every one gets closed, so all of them can stay.`
      : `${openers} '(' in all, and ${surplus} never closed. ${dropLast}: openersToKeep = ${toKeep}.`,
    'insight',
  );

  let left = toKeep;
  let open = 0;
  const out: string[] = [];
  for (let k = 0; k < text.length; k++) chars.keep(k, null);
  building.set('openersToKeep', left).set('open', 0).mark('openersToKeep', 'active');
  yield v.frame(5, `Second pass: copy the text. Keep a '(' only while openersToKeep > 0, and a ')' only when a kept '(' is open.`);

  for (let i = 0; i < text.length; i++) {
    const c = text[i];
    chars.pointer('i', i);
    if (c === '(') {
      if (left === 0) {
        chars.keep(i, 'bad');
        building.mark('openersToKeep', 'bad');
        yield v.frame(10, `'(' at ${i}: openersToKeep is 0, so this is one of the last ${unclosed} '(' that can never be closed. Skip it.`);
        continue;
      }
      left--;
      open++;
      chars.mark(i, 'active');
      building.set('openersToKeep', left).set('open', open).mark('open', 'active');
      yield v.frame(13, `'(' at ${i}: openersToKeep was above 0, so keep it and count it down to ${left}. open = ${open}.`);
    } else if (c === ')') {
      if (open === 0) {
        chars.keep(i, 'bad');
        building.mark('open', 'bad');
        yield v.frame(16, `')' at ${i}: no kept '(' is open, so it would close nothing. Skip it.`);
        continue;
      }
      open--;
      chars.mark(i, 'active');
      building.set('open', open).mark('open', 'active');
      yield v.frame(18, `')' at ${i} closes a kept '(': open = ${open}.`);
    }
    out.push(c);
    result.push(c).mark(out.length - 1, 'active');
    chars.keep(i, 'found');
    yield v.frame(20, c === '(' || c === ')' ? `Append '${c}'.` : `'${c}' is a letter, and letters always stay.`);
  }

  const answer = out.join('');
  const deleted = text.length - answer.length;
  chars.pointer('i', null);
  yield v.frame(
    22,
    deleted === 0
      ? `Return "${answer}". The brackets were balanced already, so nothing is deleted.`
      : `Return "${answer}". ${deleted === 1 ? '1 bracket is' : `${deleted} brackets are`} gone: each stray ')' and each '(' that could never be closed. No balanced result keeps more.`,
    'aha',
  );
  return answer;
};

export default trace;
