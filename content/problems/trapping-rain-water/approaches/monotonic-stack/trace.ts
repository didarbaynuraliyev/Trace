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
  const vars = v.vars();
  const st = v.stack('stack  (decreasing bar indices)');
  const stack: number[] = [];
  const levels = new Array<number>(n).fill(0);
  let water = 0;
  const units = (k: number) => `${k} unit${k === 1 ? '' : 's'}`;

  vars.set('water', 0);
  yield v.frame(3, 'Keep bar indices in a decreasing stack. When a taller bar arrives, pop basin bottoms and fill water horizontally.');

  for (let i = 0; i < n; i++) {
    bars.pointer('i', i).mark(i, 'active');

    while (stack.length > 0 && height[i] > height[stack[stack.length - 1]]) {
      const bottom = stack.pop()!;
      st.pop();
      bars.mark(i, 'active').mark(bottom, 'compare');

      if (stack.length === 0) {
        bars.keep(bottom, 'muted');
        yield v.frame(
          9,
          `Bar ${i} (${height[i]}) > bottom ${bottom} (${height[bottom]}), so pop ${bottom}—stack is now empty, meaning there is no left wall to hold water.`,
        );
        break;
      }

      const left = stack[stack.length - 1];
      const width = i - left - 1;
      const roof = Math.min(height[left], height[i]);
      const bounded = roof - height[bottom];
      const layer = width * bounded;
      water += layer;

      for (let k = left + 1; k < i; k++) {
        levels[k] = Math.max(levels[k], roof);
        if (levels[k] > height[k]) bars.fill(k, levels[k]);
      }

      bars.range(left, i).mark([left, i], 'compare').mark(bottom, 'active');
      st.mark(st.length - 1, 'compare');
      vars.set('width', width).set('bounded', bounded).set('water', water).mark('water', layer > 0 ? 'found' : 'active');
      yield v.frame(
        14,
        bounded > 0
          ? `Pop bottom ${bottom} (${height[bottom]}) between left=${left} (${height[left]}) and i=${i} (${height[i]}): width ${width} × height ${bounded} = ${units(layer)}.`
          : `Pop ${bottom} (${height[bottom]}): equal to left wall ${left} (${height[left]}), so this layer adds 0.`,
      );
      bars.range(null);
    }

    stack.push(i);
    st.push(`${i} (h=${height[i]})`).mark(st.length - 1, 'active');
    bars.mark(i, 'active');
    yield v.frame(16, `Push index ${i} (height ${height[i]}) onto stack (${stack.length} stored).`);
  }

  bars.pointer('i', null);
  yield v.frame(
    18,
    `Done: ${units(water)} trapped across horizontal layers; ${stack.length} bar${stack.length === 1 ? '' : 's'} remain on the stack with no taller right wall.`,
    'aha',
  );
  return water;
}

const trace: TraceFn<{ height: number[] }> = (input, v) => capped(run(input, v));

export default trace;
