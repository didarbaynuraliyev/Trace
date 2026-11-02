import type { TraceFn } from '@viz';

const trace: TraceFn<{ ops: string[]; args: number[][] }> = function* ({ ops, args }, v) {
  const calls = v.array('calls', ops.map((op, i) => (i === 0 ? 'new' : `${op}(${args[i].join(', ')})`)));
  const main = v.stack('stack  (all values)');
  const mins = v.stack('mins  (only new ≤ minima)');
  const result = v.vars('last result');
  const vals: number[] = [];
  const minVals: number[] = [];
  const out: (number | null)[] = [null];

  calls.pointer('op', 0).keep(0, 'done');
  yield v.frame(5, 'Keep two stacks: stack holds every pushed value, while mins only pushes values ≤ the current minimum.');

  for (let i = 1; i < ops.length; i++) {
    calls.pointer('op', i).mark(i, 'active');
    const op = ops[i];

    if (op === 'push') {
      const val = args[i][0];
      vals.push(val);
      main.push(val).mark(vals.length - 1, 'active');
      if (minVals.length === 0 || val <= minVals[minVals.length - 1]) {
        minVals.push(val);
        mins.push(val).mark(minVals.length - 1, 'found');
        yield v.frame(11, `push(${val}): ${minVals.length === 1 ? 'mins was empty' : `${val} ≤ current min`}, so push ${val} onto mins too.`);
      } else {
        mins.mark(minVals.length - 1, 'compare');
        yield v.frame(10, `push(${val}): ${val} > ${minVals[minVals.length - 1]}, so mins stays untouched.`);
      }
      out.push(null);
    } else if (op === 'pop') {
      const val = vals.pop()!;
      main.pop();
      if (val === minVals[minVals.length - 1]) {
        minVals.pop();
        mins.pop();
        yield v.frame(18, `pop() removed ${val}, which equals mins.peek(), so pop mins as well.`);
      } else {
        mins.mark(minVals.length - 1, 'compare');
        yield v.frame(17, `pop() removed ${val} ≠ ${minVals[minVals.length - 1]}, so mins keeps its top.`);
      }
      out.push(null);
    } else if (op === 'top') {
      const top = vals[vals.length - 1];
      main.mark(vals.length - 1, 'active');
      result.set('top()', top).mark('top()', 'found');
      out.push(top);
      yield v.frame(23, `top() returns stack.peek() = ${top}.`);
    } else {
      const curMin = minVals[minVals.length - 1];
      mins.mark(minVals.length - 1, 'found');
      result.set('getMin()', curMin).mark('getMin()', 'found');
      out.push(curMin);
      yield v.frame(27, `getMin() returns mins.peek() = ${curMin} in O(1).`);
    }
    calls.keep(i, 'done');
  }

  return out;
};

export default trace;
