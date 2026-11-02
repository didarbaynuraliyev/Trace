import type { TraceFn } from '@viz';

const LIMIT = 1500;

const trace: TraceFn<{ nums: number[]; target: number }> = function* ({ nums, target }, v) {
  const bars = v.array('nums', nums, { style: 'bars' });
  const vars = v.vars();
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

  vars.set('target', target).set('checks', 0);
  const f0 = emit(3, `Scan every index from 0 to ${nums.length - 1}, ignoring the rotated-sorted structure.`);
  if (f0) yield f0;

  for (let i = 0; i < nums.length; i++) {
    checks++;
    if (nums[i] === target) {
      bars.pointer('i', i).keep(i, 'found');
      vars.set('i', i).set('nums[i]', nums[i]).set('checks', checks).mark('nums[i]', 'found');
      yield v.frame(5, `nums[${i}] = ${target}: found after ${checks} check${checks === 1 ? '' : 's'}. Return ${i}.`, 'aha');
      return i;
    }

    if (!capped) {
      bars.pointer('i', i).mark(i, 'bad').keep(i, 'done');
      vars.set('i', i).set('nums[i]', nums[i]).set('checks', checks).mark('checks', 'bad');
      const f = emit(4, `nums[${i}] = ${nums[i]} ≠ ${target}; keep scanning sequentially.`);
      if (f) yield f;
    }
  }

  bars.pointer('i', null);
  vars.set('checks', checks).mark('checks', 'bad');
  yield v.frame(8, `Checked all ${checks} elements without finding ${target}. Return −1.`, 'aha');
  return -1;
};

export default trace;
