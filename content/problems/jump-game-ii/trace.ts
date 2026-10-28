import type { TraceFn } from '@viz';

const trace: TraceFn<{ nums: number[] }> = function* ({ nums }, v) {
  const n = nums.length;
  const last = n - 1;
  const arr = v.array('nums  (longest jump from i)', nums);
  const level = v.array('fewest jumps to reach index', nums.map(() => null));
  const vars = v.vars();
  let jumps = 0;
  let left = 0;
  let right = 0;
  let labelled = false;
  let frames = 0;
  const room = () => frames++ < 1500;
  const clamp = (k: number) => Math.min(k, last);
  const plural = (k: number) => `${k} jump${k === 1 ? '' : 's'}`;

  level.set(0, 0).mark(0, 'found');
  arr.range(0, 0).pointer('left', 0).pointer('right', 0);
  vars.set('jumps', jumps).set('left', left).set('right', right);
  yield v.frame(5, 'Think in levels, like a BFS. The window left..right holds every index whose fewest jumps equal the current jumps count. Level 0 is index 0 alone.');

  while (right < last) {
    if (room()) {
      vars.mark('right', 'compare');
      yield v.frame(6, `The window ends at ${right}, before the last index ${last}, so at least one more jump is needed.`);
    }

    let farthest = right;
    if (room()) {
      vars.set('farthest', farthest).mark('farthest', 'active');
      arr.pointer('farthest', clamp(farthest));
      yield v.frame(7, `farthest will become the right edge of the next window. It starts at ${right} and the scan below can only push it further.`);
    }

    for (let i = left; i <= right; i++) {
      const prev = farthest;
      const hop = i + nums[i];
      farthest = Math.max(farthest, hop);
      if (!room()) continue;
      arr.pointer('i', i).mark(i, 'active');
      for (let k = i + 1; k <= clamp(hop); k++) arr.mark(k, 'compare');
      arr.pointer('farthest', clamp(farthest));
      vars.set('i', i).set('farthest', farthest).mark('farthest', farthest > prev ? 'found' : 'compare');
      let note = farthest > prev
        ? `From ${i} one more jump reaches up to ${hop}, past ${prev}: farthest = ${farthest}.`
        : nums[i] === 0
          ? `Index ${i} can't jump at all (nums[${i}] = 0), so farthest stays ${farthest}.`
          : `From ${i} one more jump reaches only ${hop}, which doesn't beat farthest = ${farthest}.`;
      if (farthest >= last && prev < last) note += ' That already covers the last index.';
      if (i === right && right > left && hop < farthest) {
        note += ` Index ${i} was the longest possible landing of the previous jump, yet another index in the window gets further. That is why the whole window is scanned instead of always jumping as far as possible.`;
      }
      yield v.frame(9, note);
    }

    const oldLeft = left;
    const oldRight = right;
    left = right + 1;
    right = farthest;
    jumps++;
    if (!room()) continue;
    for (let k = oldLeft; k <= oldRight; k++) arr.keep(k, 'done');
    for (let k = left; k <= clamp(right); k++) level.set(k, jumps).mark(k, 'active');
    arr.pointer('i', null).pointer('farthest', null).pointer('left', left).pointer('right', clamp(right)).range(left, clamp(right));
    vars.set('jumps', jumps).set('left', left).set('right', right).mark('jumps', 'found');
    const single = left === clamp(right);
    const span = single ? `Index ${left}` : `Every index from ${left} to ${clamp(right)}`;
    const note = right >= last
      ? `${span} takes exactly ${plural(jumps)}, and this window contains the last index. None of the earlier windows did, so fewer jumps are impossible.`
      : single
        ? `Index ${left} takes exactly ${plural(jumps)}: it lies outside all earlier windows, and it is the only new index within reach.`
        : `${span} takes exactly ${plural(jumps)}: they all lie outside the earlier windows. Which one you land on doesn't matter yet, because the next window is every new index that any of them can reach.`;
    const label = !labelled ? 'insight' : undefined;
    labelled = true;
    yield v.frame(13, note, label);
  }

  arr.pointer('i', null).pointer('farthest', null).keep(last, 'found');
  level.mark(last, 'found');
  vars.mark('jumps', 'found');
  yield v.frame(
    15,
    n === 1 ? 'You already stand on the last index, so no jump is needed: return 0.' : `The window reached the last index after ${plural(jumps)}, which is the minimum: return ${jumps}.`,
    'aha',
  );
  return jumps;
};

export default trace;
