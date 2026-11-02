import type { TraceFn } from '@viz';

const LIMIT = 1500;

const trace: TraceFn<{ nums: number[]; target: number }> = function* ({ nums, target }, v) {
  const arr = v.array('nums', nums);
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
  const f0 = emit(3, `Scan left to right from index 0, ignoring that nums is sorted.`);
  if (f0) yield f0;

  for (let i = 0; i < nums.length; i++) {
    checks++;
    if (nums[i] === target) {
      arr.pointer('i', i).keep(i, 'found');
      vars.set('i', i).set('nums[i]', nums[i]).set('checks', checks).mark('nums[i]', 'found');
      yield v.frame(5, `nums[${i}] = ${target}: found after ${checks} comparison${checks === 1 ? '' : 's'}. Return ${i}.`, 'aha');
      return i;
    }

    if (!capped) {
      const passedTarget = nums[i] > target;
      arr.pointer('i', i).mark(i, passedTarget ? 'bad' : 'active').keep(i, passedTarget ? 'bad' : 'done');
      vars.set('i', i).set('nums[i]', nums[i]).set('checks', checks);
      if (passedTarget) vars.mark('checks', 'bad');
      const f = emit(
        4,
        passedTarget
          ? `nums[${i}] = ${nums[i]} > ${target}: in a sorted array ${target} can no longer appear, yet the plain scan keeps going.`
          : `nums[${i}] = ${nums[i]} ≠ ${target}; advance to index ${i + 1}.`,
      );
      if (f) yield f;
    }
  }

  arr.pointer('i', null);
  vars.set('checks', checks).mark('checks', 'bad');
  yield v.frame(
    8,
    capped
      ? `Animation capped early; scanned all ${checks} elements without finding ${target}. Return −1.`
      : `Scanned all ${checks} elements without finding ${target}. Return −1.`,
    'aha',
  );
  return -1;
};

export default trace;
