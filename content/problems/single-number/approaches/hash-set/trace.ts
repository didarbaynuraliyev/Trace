import type { TraceFn } from '@viz';

const trace: TraceFn<{ nums: number[] }> = function* ({ nums }, v) {
  const arr = v.array('nums', nums);
  const vars = v.vars();
  const shown = v.set('unpaired (still waiting for a partner)');
  const unpaired = new Set<number>();
  const firstAt = new Map<number, number>();
  let peak = 0;
  vars.set('set size', 0).set('peak size', peak);
  yield v.frame(
    3,
    'Keep the values that are still waiting for their partner. The first copy goes in, the second copy takes it out again.',
  );

  for (let i = 0; i < nums.length; i++) {
    const num = nums[i];
    arr.pointer('num', i).mark(i, 'active').keep(i, 'done');
    if (unpaired.delete(num)) {
      shown.mark(num, 'done');
      vars.set('set size', unpaired.size).mark('set size', 'active');
      arr.mark(firstAt.get(num) ?? i, 'compare');
      yield v.frame(5, `remove(${num}) succeeds: this is the second copy, so the pair is complete and leaves the set.`);
      shown.delete(num);
    } else {
      unpaired.add(num);
      firstAt.set(num, i);
      shown.add(num).mark(num, 'active');
      peak = Math.max(peak, unpaired.size);
      vars.set('set size', unpaired.size).set('peak size', peak).mark('set size', 'active');
      yield v.frame(
        6,
        `remove(${num}) finds nothing, so this is the first copy: add it. The set now holds ${unpaired.size} boxed Integer${unpaired.size === 1 ? '' : 's'}.`,
      );
    }
  }

  arr.pointer('num', null);
  const [answer] = unpaired;
  if (answer === undefined) {
    yield v.frame(9, 'The set is empty, so iterator().next() would throw. The problem guarantees one lone value, so this never happens.');
    return 0;
  }
  arr.keep(firstAt.get(answer) ?? 0, 'found');
  shown.mark(answer, 'found');
  vars.mark('peak size', 'active');
  yield v.frame(
    9,
    `Every pair left the set again, so the only value still waiting is the answer: ${answer}. The set peaked at ${peak} entr${peak === 1 ? 'y' : 'ies'}; at n = 3·10⁵ that can reach 1.5·10⁵, while XOR needs one int.`,
  );
  return answer;
};

export default trace;
