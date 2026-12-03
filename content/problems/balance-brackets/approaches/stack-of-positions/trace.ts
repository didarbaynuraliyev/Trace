import type { TraceFn } from '@viz';

const trace: TraceFn<{ text: string }> = function* ({ text }, v) {
  const chars = v.array('text', text.split(''), { style: 'chars' });
  const stack = v.stack('openPositions  (index of each open "(")');
  const vars = v.vars();
  const result = v.array('result', [], { style: 'chars' });
  const positions: number[] = [];
  const removed: boolean[] = new Array(text.length).fill(false);
  const out: string[] = [];

  vars.set('removed flags', text.length).set('stack size', 0);
  yield v.frame(4, `Allocate one removed flag per character (${text.length}) and an empty stack for the positions of open '('.`);

  for (let i = 0; i < text.length; i++) {
    const c = text[i];
    if (c === '(') {
      positions.push(i);
      stack.push(`(  at ${i}`).mark(positions.length - 1, 'active');
      chars.pointer('i', i).mark(i, 'active');
      vars.set('stack size', positions.length).mark('stack size', 'active');
      yield v.frame(8, `'(' at ${i} waits for a partner: push its position.`);
    } else if (c === ')') {
      chars.pointer('i', i);
      if (positions.length === 0) {
        removed[i] = true;
        chars.keep(i, 'bad');
        yield v.frame(11, `')' at ${i} finds the stack empty: nothing is open, so flag it as removed.`);
      } else {
        const j = positions.pop() as number;
        stack.pop();
        chars.keep([j, i], 'found');
        vars.set('stack size', positions.length);
        yield v.frame(13, `')' at ${i} closes the newest open '(' at ${j}: pop it.`);
      }
    }
  }

  chars.pointer('i', null);
  for (let k = positions.length - 1; k >= 0; k--) {
    removed[positions[k]] = true;
    chars.keep(positions[k], 'bad');
    stack.mark(k, 'bad');
    yield v.frame(18, `'(' at ${positions[k]} is still on the stack after the scan: it is never closed, so flag it as removed.`);
  }

  for (let i = 0; i < text.length; i++) {
    if (removed[i]) continue;
    out.push(text[i]);
    result.push(text[i]).mark(out.length - 1, 'active');
    chars.pointer('i', i).mark(i, 'active');
    yield v.frame(23, `Index ${i} is not flagged: append '${text[i]}'.`);
  }

  const answer = out.join('');
  chars.pointer('i', null);
  yield v.frame(26, `Return "${answer}". It needed ${text.length} flags and a stack of positions, where the counting approach needs only a few counters.`, 'aha');
  return answer;
};

export default trace;
