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

function* run({ height }: { height: number[] }, v: Viz): Generator<Frame, number, void> {
  const n = height.length;
  const bars = v.array('height', height, { style: 'bars' });
  const leftArr = v.array('leftMax', height.map(() => null));
  const rightArr = v.array('rightMax', height.map(() => null));
  const vars = v.vars();
  const leftMax = new Array<number>(n).fill(0);
  const rightMax = new Array<number>(n).fill(0);
  const units = (k: number) => `${k} unit${k === 1 ? '' : 's'}`;

  vars.set('water', 0);
  yield v.frame(5, `Allocate two arrays of length ${n} (2n = ${2 * n} extra ints) to precompute leftMax and rightMax.`);

  leftMax[0] = height[0];
  leftArr.set(0, leftMax[0]).mark(0, 'active');
  bars.pointer('i', 0).mark(0, 'active');
  yield v.frame(6, `Pass 1 (left → right): leftMax[0] = height[0] = ${leftMax[0]}.`);

  for (let i = 1; i < n; i++) {
    leftMax[i] = Math.max(leftMax[i - 1], height[i]);
    bars.pointer('i', i).mark(i, 'active');
    leftArr.set(i, leftMax[i]).mark(i, 'active').mark(i - 1, 'compare');
    yield v.frame(8, `leftMax[${i}] = max(${leftMax[i - 1]}, ${height[i]}) = ${leftMax[i]}.`);
  }

  rightMax[n - 1] = height[n - 1];
  rightArr.set(n - 1, rightMax[n - 1]).mark(n - 1, 'active');
  bars.pointer('i', n - 1).mark(n - 1, 'active');
  yield v.frame(10, `Pass 2 (right → left): rightMax[${n - 1}] = height[${n - 1}] = ${rightMax[n - 1]}.`);

  for (let i = n - 2; i >= 0; i--) {
    rightMax[i] = Math.max(rightMax[i + 1], height[i]);
    bars.pointer('i', i).mark(i, 'active');
    rightArr.set(i, rightMax[i]).mark(i, 'active').mark(i + 1, 'compare');
    yield v.frame(12, `rightMax[${i}] = max(${rightMax[i + 1]}, ${height[i]}) = ${rightMax[i]}.`);
  }

  let water = 0;
  for (let i = 0; i < n; i++) {
    const level = Math.min(leftMax[i], rightMax[i]);
    const added = level - height[i];
    water += added;
    bars.pointer('i', i).keep(i, 'done').mark(i, 'active');
    leftArr.mark(i, 'compare');
    rightArr.mark(i, 'compare');
    if (added > 0) bars.fill(i, level);
    vars.set('water', water).mark('water', added > 0 ? 'found' : 'active');
    yield v.frame(
      16,
      added > 0
        ? `Pass 3, bar ${i}: min(${leftMax[i]}, ${rightMax[i]}) − ${height[i]} = ${units(added)}.`
        : `Pass 3, bar ${i}: min(${leftMax[i]}, ${rightMax[i]}) − ${height[i]} = 0.`,
    );
  }

  bars.pointer('i', null);
  yield v.frame(18, `Total trapped: ${units(water)} using three passes and two length-${n} arrays.`, 'aha');
  return water;
}

const trace: TraceFn<{ height: number[] }> = (input, v) => capped(run(input, v));

export default trace;
