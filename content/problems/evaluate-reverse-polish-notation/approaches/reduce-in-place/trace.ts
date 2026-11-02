import type { Frame, TraceFn, Viz } from '@viz';

const LIMIT = 1500;
const OPS = ['+', '-', '*', '/'];

function apply(op: string, left: number, right: number): number {
  if (op === '+') return (left + right) | 0;
  if (op === '-') return (left - right) | 0;
  if (op === '*') return Math.imul(left, right);
  return (left / right) | 0;
}

function* capped<R>(steps: Generator<Frame, R, void>): Generator<Frame, R, void> {
  let shown = 0;
  let last: Frame | null = null;
  for (;;) {
    const step = steps.next();
    if (step.done) {
      if (last) yield last;
      return step.value;
    }
    if (shown < LIMIT) {
      shown++;
      yield step.value;
    } else {
      last = step.value;
    }
  }
}

function* run({ tokens }: { tokens: string[] }, v: Viz): Generator<Frame, number, void> {
  const list = [...tokens];
  const arr = v.array('list  (ArrayList)', list);
  const vars = v.vars();
  let steps = 0;

  vars.set('scans + shifts', 0);
  yield v.frame(3, 'Copy tokens into an ArrayList. Repeatedly scan from index 0 to find the first operator and collapse [left, right, op] in place.');

  while (list.length > 1) {
    for (let i = 0; i < list.length; i++) {
      steps++;
      arr.pointer('i', i).mark(i, i > 0 ? 'bad' : 'active');
      vars.set('scans + shifts', steps).mark('scans + shifts', 'active');
      const token = list[i];

      if (OPS.includes(token)) {
        const left = Number(list[i - 2]) | 0;
        const right = Number(list[i - 1]) | 0;
        const value = apply(token, left, right) || 0;
        const shifted = list.length - 1 - i;
        steps += 2 * shifted;

        arr.range(i - 2, i).mark([i - 2, i - 1], 'compare').mark(i, 'active');
        yield v.frame(10, `Found '${token}' at index ${i}: compute ${left} ${token} ${right} = ${value}.`);

        list.splice(i - 2, 3, String(value));
        arr.setAll(list).range(null).pointer('i', i - 2).mark(i - 2, 'found');
        vars.set('scans + shifts', steps).mark('scans + shifts', shifted > 0 ? 'bad' : 'active');
        yield v.frame(
          18,
          `Replace triple with "${value}" and shift ${shifted} trailing element${shifted === 1 ? '' : 's'} left; restart scan at index 0.`,
        );
        break;
      } else {
        yield v.frame(6, `Index ${i} ("${token}") is an operand—scan on.`);
      }
    }
  }

  const ans = Number(list[0]) | 0;
  arr.pointer('i', null).keep(0, 'found');
  yield v.frame(23, `Reduced to one token: ${ans} (${steps} scan and shift operations).`, 'aha');
  return ans || 0;
}

const trace: TraceFn<{ tokens: string[] }> = (input, v) => capped(run(input, v));

export default trace;
