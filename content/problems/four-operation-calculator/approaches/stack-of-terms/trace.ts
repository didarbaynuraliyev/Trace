import type { TraceFn } from '@viz';

const isDigit = (c: string) => c >= '0' && c <= '9';
const PUSH_LINE: Record<string, number> = { '+': 12, '-': 13, '*': 14, '/': 15 };

const trace: TraceFn<{ expression: string }> = function* ({ expression }, v) {
  const chars = v.array('expression', expression.split(''), { style: 'chars' });
  const vars = v.vars();
  const stack = v.stack('terms  (each one waits to be added)');
  const terms: number[] = [];
  let number = 0;
  let pending = '+';

  vars.set('number', 0).set('pending', '+');
  yield v.frame(5, 'Read the expression once. Every finished term goes on a stack, and a * or / rewrites the newest term in place.');

  for (let i = 0; i <= expression.length; i++) {
    const atEnd = i === expression.length;
    const c = atEnd ? '+' : expression[i];
    chars.pointer('i', atEnd ? null : i);
    if (isDigit(c)) {
      number = number * 10 + (c.charCodeAt(0) - 48);
      chars.mark(i, 'active');
      vars.set('number', number).mark('number', 'active');
      yield v.frame(9, `Digit ${c}: number = ${number}.`);
      continue;
    }
    if (c === ' ') continue;

    const reason = atEnd ? 'The end works like one more "+".' : `'${c}' ends the number ${number}.`;
    if (!atEnd) chars.mark(i, 'active');
    if (pending === '+' || pending === '-') {
      const value = pending === '+' ? number : -number || 0;
      terms.push(value);
      stack.push(value).mark(terms.length - 1, 'active');
      yield v.frame(PUSH_LINE[pending], `${reason} The pending '${pending}' starts a new term: push ${value}.`);
    } else {
      const top = terms.pop() as number;
      const value = (pending === '*' ? Math.imul(top, number) : Math.trunc(top / number)) || 0;
      terms.push(value);
      stack.pop();
      stack.push(value).mark(terms.length - 1, 'active');
      yield v.frame(PUSH_LINE[pending], `${reason} The pending '${pending}' binds tighter, so pop the newest term and push ${top} ${pending} ${number} = ${value}.`);
    }
    pending = c;
    number = 0;
    vars.set('pending', c).set('number', 0);
    if (!atEnd) yield v.frame(17, `'${c}' becomes the pending operator.`);
  }

  let total = 0;
  vars.set('total', 0).set('stack size', terms.length).mark('stack size', 'bad');
  yield v.frame(21, `All ${terms.length} terms sit on the stack at once. Now add them up, newest first.`);
  for (let k = terms.length - 1; k >= 0; k--) {
    total = (total + terms[k]) | 0;
    stack.mark(k, 'found');
    vars.set('total', total).mark('total', 'active');
    yield v.frame(23, `total += ${terms[k]} → ${total}.`);
  }

  yield v.frame(25, `Return ${total}. The answer is right, but the stack held every term, while a single running total would have been enough.`, 'aha');
  return total;
};

export default trace;
