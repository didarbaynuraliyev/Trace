import type { TraceFn } from '@viz';

const LIMIT = 1500;

const trace: TraceFn<{ nums: number[] }> = function* ({ nums }, v) {
  const bars = v.array('nums', nums, { style: 'bars' });
  const vars = v.vars();
  let min = nums[0];
  let minIdx = 0;
  let checks = 0;
  let frames = 0;
  let capped = false;
  const emit = (line: number, note: string, label?: string) => {
    if (frames >= LIMIT) {
      capped = true;
      return null;
    }
    frames++;
    return v.frame(line, note, label);
  };

  bars.pointer('i', 0).keep(0, 'found');
  vars.set('min', min).set('checks', 0).mark('min', 'found');
  const f0 = emit(3, `Start with min = nums[0] = ${min} and scan every remaining element.`);
  if (f0) yield f0;

  let sawDrop = false;
  for (let i = 1; i < nums.length; i++) {
    checks++;
    const dropped = nums[i] < nums[i - 1];
    if (nums[i] < min) {
      bars.keep(minIdx, 'done');
      min = nums[i];
      minIdx = i;
      sawDrop = true;
      if (!capped) {
        bars.pointer('i', i).keep(i, 'found').mark(i, 'found');
        vars.set('i', i).set('min', min).set('checks', checks).mark('min', 'found');
        const f = emit(6, `nums[${i}] = ${nums[i]} < min: new minimum ${min} right after the rotation drop.`);
        if (f) yield f;
      }
    } else if (!capped) {
      const wastedAfterDrop = sawDrop && !dropped;
      bars.pointer('i', i).mark(i, wastedAfterDrop ? 'bad' : 'active').keep(i, wastedAfterDrop ? 'bad' : 'done');
      vars.set('i', i).set('checks', checks);
      if (wastedAfterDrop) vars.mark('checks', 'bad');
      const f = emit(
        5,
        wastedAfterDrop
          ? `nums[${i}] = ${nums[i]} ≥ min = ${min}: the single drop already passed, so every remaining bar climbs—wasted check.`
          : `nums[${i}] = ${nums[i]} ≥ min = ${min}; still climbing before the drop.`,
      );
      if (f) yield f;
    }
  }

  bars.pointer('i', null).keep(minIdx, 'found');
  vars.set('min', min).set('checks', checks).mark('min', 'found');
  if (checks > 2) vars.mark('checks', 'bad');
  yield v.frame(9, `Scanned all ${nums.length} elements (${checks} comparisons) — minimum is ${min}.`, 'aha');
  return min;
};

export default trace;
