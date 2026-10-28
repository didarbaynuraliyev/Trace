import type { TraceFn } from '@viz';

const OPERATORS = ['+', '-', '*', '/'];
const APPLY_LINE: Record<string, number> = { '+': 22, '-': 23, '*': 24, '/': 25 };

function apply(op: string, left: number, right: number): number {
  if (op === '+') return (left + right) | 0;
  if (op === '-') return (left - right) | 0;
  if (op === '*') return Math.imul(left, right);
  return (left / right) | 0;
}

const trace: TraceFn<{ tokens: string[] }> = function* ({ tokens }, v) {
  const tape = v.array('tokens', tokens);
  const vars = v.vars();
  const stack = v.stack('stack  (value = what it stands for)');
  const values: number[] = [];
  const exprs: string[] = [];
  let labelled = false;

  const wrap = (e: string) => (e.includes(' ') ? `(${e})` : e);
  const entry = (k: number) => (exprs[k].includes(' ') && exprs[k].length <= 26 ? `${values[k]} = ${exprs[k]}` : `${values[k]}`);

  yield v.frame(3, 'Read the tokens left to right. Numbers wait on the stack; each operator combines the two newest values.');

  for (let t = 0; t < tokens.length; t++) {
    const token = tokens[t];
    tape.pointer('t', t).mark(t, 'active');

    if (!OPERATORS.includes(token)) {
      const value = Number(token) | 0;
      values.push(value);
      exprs.push(String(value));
      stack.push(entry(values.length - 1)).mark(values.length - 1, 'active');
      tape.keep(t, 'done');
      yield v.frame(10, `${token} is a number. Push it: it waits until an operator needs it.`);
      continue;
    }

    const top = values.length - 1;
    stack.mark(top, 'compare').mark(top - 1, 'compare');
    yield v.frame(5, `'${token}' is an operator. It combines the two newest values on the stack: ${values[top - 1]} and ${values[top]}.`);

    const right = values.pop() as number;
    const rightExpr = exprs.pop() as string;
    stack.pop();
    stack.mark(top - 1, 'compare');
    vars.set('right', right).mark('right', 'active');
    tape.mark(t, 'active');
    yield v.frame(6, `Pop the right operand first: ${right} was pushed last.`);

    const left = values.pop() as number;
    const leftExpr = exprs.pop() as string;
    stack.pop();
    vars.set('left', left).mark('left', 'active');
    tape.mark(t, 'active');
    yield v.frame(7, `Then pop the left operand: ${left}.`);

    const result = apply(token, left, right);
    vars.set('result', result).mark('result', 'found');
    tape.mark(t, 'active');
    const inexact = token === '/' && left % right !== 0;
    const note = inexact
      ? `${left} / ${right} ≈ ${(left / right).toFixed(2)}, and truncating toward zero gives ${result}.`
      : `${left} ${token} ${right} = ${result}.`;
    const insight = !labelled;
    labelled = true;
    yield v.frame(APPLY_LINE[token], insight ? `${note} The order is left ${token} right, the reverse of the order they came off the stack.` : note, insight ? 'insight' : undefined);

    values.push(result);
    exprs.push(`${wrap(leftExpr)} ${token} ${wrap(rightExpr)}`);
    stack.push(entry(values.length - 1)).mark(values.length - 1, 'found');
    tape.keep(t, 'done');
    yield v.frame(8, `Push ${result} back. To the tokens that follow, it is just another operand.`);
  }

  tape.pointer('t', null);
  stack.mark(0, 'found');
  yield v.frame(13, `The tokens are used up and one value is left: ${values[0]}, the value of the whole expression.`, 'aha');
  return values[0];
};

export default trace;
