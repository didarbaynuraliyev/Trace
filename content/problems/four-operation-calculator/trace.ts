import type { TraceFn } from '@viz';

const isDigit = (c: string) => c >= '0' && c <= '9';
const tighten = (op: string, left: number, right: number) => (op === '*' ? Math.imul(left, right) : Math.trunc(left / right)) || 0;

const trace: TraceFn<{ expression: string }> = function* ({ expression }, v) {
  const chars = v.array('expression', expression.split(''), { style: 'chars' });
  const vars = v.vars();
  let total = 0;
  let term = 0;
  let number = 0;
  let pending = '+';
  let flushed = false;
  let labelled = false;

  vars.set('total', 0).set('term', 0).set('number', 0).set('pending', '+');
  yield v.frame(6, 'total holds the terms that are finished, term is the product still being built, and pending is the operator in front of the number being read. Pretend the expression starts with "+".');

  for (let i = 0; i <= expression.length; i++) {
    const atEnd = i === expression.length;
    const c = atEnd ? '+' : expression[i];
    chars.pointer('i', atEnd ? null : i);
    if (isDigit(c)) {
      const before = number;
      number = number * 10 + (c.charCodeAt(0) - 48);
      chars.mark(i, 'active');
      vars.set('number', number).mark('number', 'active');
      const continued = i > 0 && isDigit(expression[i - 1]);
      yield v.frame(10, continued ? `Another digit: number = ${before} · 10 + ${c} = ${number}.` : `Digit ${c} starts a number: number = ${number}.`);
      continue;
    }
    if (c === ' ') continue;

    const reason = atEnd ? 'The expression ends: treat the end as one more "+" so the last number is applied too.' : `'${c}' ends the number ${number}.`;
    if (!atEnd) chars.mark(i, 'active');
    if (pending === '+' || pending === '-') {
      const finished = term;
      total = (total + term) | 0;
      vars.set('total', total).mark('total', 'found');
      yield v.frame(
        13,
        flushed
          ? `${reason} The pending '${pending}' starts a new term, so nothing can change the old term ${finished} any more: total = ${total}.`
          : `${reason} The pending '${pending}' starts the first term. There is no earlier term to add yet, so total stays ${total}.`,
      );
      flushed = true;
      term = pending === '+' ? number : -number || 0;
      vars.set('term', term).mark('term', 'active');
      yield v.frame(14, pending === '+' ? `The new term starts as ${number}.` : `The new term starts as -${number}: the minus sign travels with the term.`);
    } else {
      const before = term;
      term = tighten(pending, term, number);
      vars.set('term', term).mark('term', 'active').mark('total', 'muted');
      const insight: boolean = !labelled;
      labelled = true;
      const shown = pending === '*' ? `${before} * ${number} = ${term}` : `${before} / ${number} = ${term}${before % number !== 0 ? ', truncated toward zero' : ''}`;
      yield v.frame(16, `${reason} The pending '${pending}' binds tighter than + and -, so it changes only the term: ${shown}. total stays ${total}.`, insight ? 'insight' : undefined);
    }

    pending = c;
    number = 0;
    vars.set('pending', c).set('number', 0);
    if (!atEnd) {
      vars.mark('pending', 'active');
      yield v.frame(18, `'${c}' becomes the pending operator. It waits for the number after it.`);
    }
  }

  const answer = (total + term) | 0;
  vars.mark('total', 'found').mark('term', 'found');
  yield v.frame(22, `Add the last term: ${total} + ${term < 0 ? `(${term})` : term} = ${answer}.`, 'aha');
  return answer;
};

export default trace;
