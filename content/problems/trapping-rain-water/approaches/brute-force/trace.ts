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
  let water = 0;
  let scans = 0;
  const units = (k: number) => `${k} unit${k === 1 ? '' : 's'}`;

  vars.set('leftMax', 0).set('rightMax', 0).set('water', 0).set('scans', 0);
  yield v.frame(3, `For each bar i, scan 0..i for leftMax and i..n−1 for rightMax from scratch.`);

  for (let i = 0; i < n; i++) {
    let leftMax = 0;
    bars.pointer('i', i).pointer('l', null).pointer('r', null);
    for (let l = 0; l <= i; l++) {
      leftMax = Math.max(leftMax, height[l]);
      scans++;
      bars.pointer('l', l).range(0, i).mark(i, 'active').mark(l, i > 0 ? 'bad' : 'compare');
      vars.set('leftMax', leftMax).set('scans', scans).mark('scans', 'active');
      yield v.frame(
        7,
        i === 0
          ? `Bar 0: left scan checks height[0] = ${height[0]} → leftMax = ${leftMax}.`
          : `Bar ${i}: re-scan left l = ${l} (${height[l]}) → leftMax = ${leftMax}.`,
      );
    }

    let rightMax = 0;
    bars.pointer('l', null);
    for (let r = i; r < n; r++) {
      rightMax = Math.max(rightMax, height[r]);
      scans++;
      bars.pointer('r', r).range(i, n - 1).mark(i, 'active').mark(r, i > 0 ? 'bad' : 'compare');
      vars.set('rightMax', rightMax).set('scans', scans).mark('scans', 'active');
      yield v.frame(11, `Bar ${i}: scan right r = ${r} (${height[r]}) → rightMax = ${rightMax}.`);
    }

    bars.pointer('r', null).range(null);
    const level = Math.min(leftMax, rightMax);
    const added = level - height[i];
    water += added;
    bars.keep(i, 'done').mark(i, 'active');
    if (added > 0) bars.fill(i, level);
    vars.set('water', water).mark('water', added > 0 ? 'found' : 'active');
    yield v.frame(
      13,
      added > 0
        ? `Bar ${i}: min(${leftMax}, ${rightMax}) − ${height[i]} = ${units(added)} trapped.`
        : `Bar ${i}: min(${leftMax}, ${rightMax}) − ${height[i]} = 0; water runs off.`,
    );
  }

  bars.pointer('i', null);
  vars.mark('scans', 'active');
  yield v.frame(
    15,
    `Total trapped: ${units(water)} after ${scans} bar reads (n·(n + 1) = ${n * (n + 1)} for n = ${n}).`,
    'aha',
  );
  return water;
}

const trace: TraceFn<{ height: number[] }> = (input, v) => capped(run(input, v));

export default trace;
