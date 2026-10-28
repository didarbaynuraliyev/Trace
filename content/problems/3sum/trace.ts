import type { TraceFn } from '@viz';

const trace: TraceFn<{ nums: number[] }> = function* ({ nums }, v) {
  const arr = v.array('nums', nums);
  const vars = v.vars();
  const list = v.queue('triplets');
  const triplets: number[][] = [];
  let labelled = false;
  const shade = (l: number, r: number) => arr.range(l <= r ? l : null, r);

  yield v.frame(3, 'Sort first: equal values end up side by side, and moving a pointer then changes the sum in a known direction.');
  nums.sort((a, b) => a - b);
  nums.forEach((x, k) => arr.set(k, x));
  yield v.frame(4, 'Sorted. Each triplet is built from its smallest value nums[i] plus a pair somewhere to its right.');

  for (let i = 0; i < nums.length - 2; i++) {
    arr.pointer('i', i).pointer('l', null).pointer('r', null).range(null);
    if (nums[i] > 0) {
      for (let k = i; k < nums.length; k++) arr.keep(k, 'muted');
      arr.mark(i, 'active');
      yield v.frame(7, `nums[i] = ${nums[i]} is positive and everything to its right is at least as big, so no sum from here on can be 0. Stop.`);
      break;
    }
    if (i > 0 && nums[i] === nums[i - 1]) {
      arr.keep(i, 'muted').mark(i, 'active');
      yield v.frame(10, `${nums[i]} again. Every triplet that starts with ${nums[i]} was already found, so skip it.`);
      continue;
    }

    let l = i + 1;
    let r = nums.length - 1;
    arr.pointer('l', l).pointer('r', r).mark(i, 'active');
    shade(l, r);
    yield v.frame(13, `Fix nums[i] = ${nums[i]}. The shaded part must now supply a pair adding up to ${-nums[i]}, searched from both ends.`);

    while (l < r) {
      const sum = nums[i] + nums[l] + nums[r];
      vars.set('sum', sum).mark('sum', 'active');
      arr.mark(i, 'active').mark([l, r], 'compare');
      yield v.frame(15, `sum = ${nums[i]} + ${nums[l]} + ${nums[r]} = ${sum}`);

      if (sum < 0) {
        l++;
        arr.pointer('l', l).mark(i, 'active');
        shade(l, r);
        yield v.frame(17, `${sum} is below 0 and nums[r] is already the largest choice, so only a bigger nums[l] can help. Move l right.`);
      } else if (sum > 0) {
        r--;
        arr.pointer('r', r).mark(i, 'active');
        shade(l, r);
        yield v.frame(19, `${sum} is above 0 and nums[l] is already the smallest choice, so only a smaller nums[r] can help. Move r left.`);
      } else {
        const triplet = [nums[i], nums[l], nums[r]];
        triplets.push(triplet);
        list.push(triplet).mark(list.length - 1, 'found');
        arr.mark([i, l, r], 'found');
        vars.mark('sum', 'found');
        const label = labelled ? undefined : 'insight';
        labelled = true;
        yield v.frame(21, `The sum is 0, so record [${triplet.join(', ')}].`, label);

        l++;
        r--;
        arr.pointer('l', l).pointer('r', r).mark(i, 'active');
        shade(l, r);
        yield v.frame(23, `Move both pointers in. With ${nums[i]} and ${triplet[1]} kept, only another ${triplet[2]} would give 0, and that is the same triplet.`);

        while (l < r && nums[l] === nums[l - 1]) {
          l++;
          arr.pointer('l', l).mark(l - 1, 'muted').mark(i, 'active');
          shade(l, r);
          yield v.frame(25, `${nums[l - 1]} is the value l just used, so it would only repeat that triplet. Skip it.`);
        }
      }
    }
    arr.keep(i, 'done');
  }

  arr.pointer('i', null).pointer('l', null).pointer('r', null).range(null);
  const count = triplets.length;
  yield v.frame(30, count === 0 ? 'No three values add up to 0, so the list is empty.' : `Done: ${count} distinct triplet${count === 1 ? '' : 's'} add up to 0.`, 'aha');
  return triplets;
};

export default trace;
