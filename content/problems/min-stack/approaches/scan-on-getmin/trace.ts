import type { Frame, TraceFn, Viz } from '@viz';

const LIMIT = 1500;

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

function* run({ ops, args }: { ops: string[]; args: number[][] }, v: Viz): Generator<Frame, (number | null)[], void> {
  const calls = v.array('calls', ops.map((op, i) => (i === 0 ? 'new' : `${op}(${args[i].join(', ')})`)));
  const st = v.stack('stack  (values only)');
  const vars = v.vars();
  const vals: number[] = [];
  const out: (number | null)[] = [null];
  let getMinScans = 0;

  calls.pointer('op', 0).keep(0, 'done');
  vars.set('getMin scans', 0);
  yield v.frame(4, 'A plain stack of values. push, pop and top are O(1), but every getMin() must scan the whole stack.');

  for (let i = 1; i < ops.length; i++) {
    calls.pointer('op', i).mark(i, 'active');
    const op = ops[i];

    if (op === 'push') {
      const val = args[i][0];
      vals.push(val);
      st.push(val).mark(vals.length - 1, 'active');
      out.push(null);
      yield v.frame(8, `push(${val})`);
    } else if (op === 'pop') {
      const popped = vals.pop()!;
      st.pop();
      out.push(null);
      yield v.frame(12, `pop() removes ${popped}`);
    } else if (op === 'top') {
      const top = vals[vals.length - 1];
      st.mark(vals.length - 1, 'active');
      vars.set('last result', top).mark('last result', 'found');
      out.push(top);
      yield v.frame(16, `top() = ${top}`);
    } else {
      let min = Infinity;
      for (let k = vals.length - 1; k >= 0; k--) {
        min = Math.min(min, vals[k]);
        getMinScans++;
        st.mark(k, 'bad');
        vars.set('min', min).set('getMin scans', getMinScans).mark('getMin scans', 'bad');
        yield v.frame(22, `getMin() scans stack entry ${vals[k]} → running min = ${min}.`);
      }
      vars.set('last result', min).mark('last result', 'found');
      out.push(min);
      yield v.frame(24, `getMin() = ${min} after scanning all ${vals.length} element${vals.length === 1 ? '' : 's'}.`);
    }
    calls.keep(i, 'done');
  }

  return out;
}

const trace: TraceFn<{ ops: string[]; args: number[][] }> = (input, v) => capped(run(input, v));

export default trace;
