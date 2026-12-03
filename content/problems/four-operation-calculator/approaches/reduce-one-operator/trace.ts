import type { TraceFn } from '@viz';

const isDigit = (c: string) => c >= '0' && c <= '9';

function firstOperator(current: string, operators: string): { at: number; reads: number } {
  for (let i = 1; i < current.length; i++) {
    if (operators.includes(current[i])) return { at: i, reads: i };
  }
  return { at: -1, reads: Math.max(0, current.length - 1) };
}

function apply(op: string, left: number, right: number): number {
  if (op === '+') return (left + right) | 0;
  if (op === '-') return (left - right) | 0;
  if (op === '*') return Math.imul(left, right) || 0;
  return Math.trunc(left / right) || 0;
}

const range = (from: number, to: number) => Array.from({ length: Math.max(0, to - from) }, (_, k) => from + k);

const trace: TraceFn<{ expression: string }> = function* ({ expression }, v) {
  let current = expression.split(' ').join('');
  const cells = v.array('current', current.split(''), { style: 'chars' });
  const vars = v.vars();
  let reads = 0;
  let copied = 0;

  vars.set('char reads', 0).set('chars copied', 0);
  yield v.frame(3, 'Drop the spaces. Then evaluate one operator at a time: the first * or /, or, once none is left, the first + or -.');

  for (;;) {
    const tight = firstOperator(current, '*/');
    reads += tight.reads;
    vars.set('char reads', reads).mark('char reads', 'active');
    let at = tight.at;
    if (at >= 0) {
      cells.pointer('op', at).mark(at, 'active');
      yield v.frame(5, `Scan from index 1 for '*' or '/': the first one is '${current[at]}' at ${at}.`);
    } else {
      cells.pointer('op', null).mark(range(1, current.length), 'bad');
      vars.mark('char reads', 'bad');
      yield v.frame(5, `Scan all of "${current}" for '*' or '/': none is left, so ${tight.reads === 1 ? 'that 1 read' : `those ${tight.reads} reads`} found nothing.`);
      const loose = firstOperator(current, '+-');
      reads += loose.reads;
      vars.set('char reads', reads);
      at = loose.at;
      if (at < 0) {
        const answer = Number(current) | 0;
        cells.keep(range(0, current.length), 'found');
        yield v.frame(10, `No operator is left, so "${current}" is the answer: ${reads} characters read and ${copied} copied for an expression of ${expression.length}.`, 'aha');
        return answer;
      }
      cells.pointer('op', at).mark(at, 'active');
      yield v.frame(7, `Scan again for '+' or '-': the first one is '${current[at]}' at ${at}.`);
    }

    let start = at - 1;
    while (start > 0 && isDigit(current[start - 1])) start--;
    if (start === 1 && current[0] === '-') start = 0;
    let end = at + 1;
    while (end < current.length && isDigit(current[end])) end++;
    const left = Number(current.slice(start, at)) | 0;
    const right = Number(current.slice(at + 1, end)) | 0;
    const op = current[at];
    const value = apply(op, left, right);
    cells.range(start, end - 1).mark(range(start, at), 'compare').mark(range(at + 1, end), 'compare').mark(at, 'active');
    yield v.frame(38, `Walk out from the operator to find its operands: ${left} ${op} ${right} = ${value}.`);

    current = current.slice(0, start) + String(value) + current.slice(end);
    copied += current.length;
    cells.setAll(current.split('')).range(null).pointer('op', null).mark(range(start, start + String(value).length), 'found');
    vars.set('chars copied', copied).mark('chars copied', 'bad');
    yield v.frame(12, `Rebuild the string around ${value}: "${current}". All ${current.length} characters are copied again, then the next scan starts from the left.`);
  }
};

export default trace;
