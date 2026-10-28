import type { TraceFn } from '@viz';

const trace: TraceFn<{ ops: string[]; args: number[][] }> = function* ({ ops, args }, v) {
  const calls = v.array('calls', ops.map((op, i) => (i === 0 ? 'new' : `${op}(${args[i].join(', ')})`)));
  const stack = v.stack('stack  (value · min so far)');
  const result = v.vars('last result');
  const pairs: [number, number][] = [];
  const out: (number | null)[] = [null];
  let labelled = false;

  calls.pointer('op', 0).keep(0, 'done');
  yield v.frame(4, 'An empty stack. Every entry will store its value and the minimum of everything at or below it.');

  for (let i = 1; i < ops.length; i++) {
    calls.pointer('op', i).mark(i, 'active');
    const top = pairs[pairs.length - 1];
    if (ops[i] === 'push') {
      const val = args[i][0];
      const min = top ? Math.min(val, top[1]) : val;
      yield v.frame(8, top ? `min(${val}, ${top[1]}) = ${min}` : `The stack is empty, so ${val} is the minimum so far`);
      pairs.push([val, min]);
      stack.push(`${val} · min ${min}`).mark(pairs.length - 1, 'found');
      out.push(null);
      const insight: boolean = !labelled && min !== val;
      labelled ||= insight;
      yield v.frame(9, `Push (${val}, ${min})${insight ? `: ${val} is bigger, but the entry still remembers the minimum ${min}` : ''}`, insight ? 'insight' : undefined);
    } else if (ops[i] === 'pop') {
      stack.mark(pairs.length - 1, 'bad');
      yield v.frame(13, `Pop (${top[0]}, ${top[1]})`);
      pairs.pop();
      stack.pop();
      out.push(null);
      const below = pairs[pairs.length - 1];
      yield v.frame(13, below ? `The new top (${below[0]}, ${below[1]}) already knows its own minimum` : 'The stack is empty again');
    } else if (ops[i] === 'top') {
      stack.mark(pairs.length - 1, 'active');
      result.set('top()', top[0]).mark('top()', 'found');
      out.push(top[0]);
      yield v.frame(17, `top() returns the value of the top entry: ${top[0]}`);
    } else {
      stack.mark(pairs.length - 1, 'found');
      result.set('getMin()', top[1]).mark('getMin()', 'found');
      out.push(top[1]);
      yield v.frame(21, `getMin() reads the minimum stored with the top entry: ${top[1]}. No scanning.`);
    }
    calls.keep(i, 'done');
  }
  return out;
};

export default trace;
