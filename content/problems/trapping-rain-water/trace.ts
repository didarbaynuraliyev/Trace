import type { TraceFn } from '@viz';

const trace: TraceFn<{ height: number[] }> = function* ({ height }, v) {
  const bars = v.array('height', height, { style: 'bars' });
  const vars = v.vars();
  let l = 0;
  let r = height.length - 1;
  let leftMax = 0;
  let rightMax = 0;
  let water = 0;
  let labelled = false;
  const units = (k: number) => `${k} unit${k === 1 ? '' : 's'}`;

  vars.set('leftMax', leftMax).set('rightMax', rightMax).set('water', water);
  bars.pointer('l', l).pointer('r', r).range(l, r);
  yield v.frame(7, 'Water above a bar rises to the lower of the tallest bars on its left and right. l and r settle one bar per step from the outside in.');

  while (l < r) {
    if (height[l] < height[r]) {
      bars.mark(l, 'active').mark(r, 'compare');
      yield v.frame(9, `${height[l]} < ${height[r]}. The wall at r is at least as tall as anything settled on the left, so for bar l only leftMax matters.`);

      leftMax = Math.max(leftMax, height[l]);
      const added = leftMax - height[l];
      water += added;
      vars.set('leftMax', leftMax).set('water', water).mark('leftMax', 'active');
      bars.keep(l, 'done').mark(l, 'active');
      if (added > 0) {
        bars.fill(l, leftMax);
        vars.mark('water', 'found');
      }
      const label = added > 0 && !labelled ? 'insight' : undefined;
      if (label) labelled = true;
      yield v.frame(11, added > 0
        ? `leftMax is ${leftMax}, so bar l holds ${leftMax} − ${height[l]} = ${units(added)}.`
        : `Nothing to the left is taller than ${height[l]}, so leftMax = ${leftMax} and no water sits on this bar.`, label);
      l++;
    } else {
      bars.mark(r, 'active').mark(l, 'compare');
      const cmp = height[l] === height[r] ? '=' : '>';
      yield v.frame(9, `${height[l]} ${cmp} ${height[r]}. The wall at l is at least as tall as anything settled on the right, so for bar r only rightMax matters.`);

      rightMax = Math.max(rightMax, height[r]);
      const added = rightMax - height[r];
      water += added;
      vars.set('rightMax', rightMax).set('water', water).mark('rightMax', 'active');
      bars.keep(r, 'done').mark(r, 'active');
      if (added > 0) {
        bars.fill(r, rightMax);
        vars.mark('water', 'found');
      }
      const label = added > 0 && !labelled ? 'insight' : undefined;
      if (label) labelled = true;
      yield v.frame(15, added > 0
        ? `rightMax is ${rightMax}, so bar r holds ${rightMax} − ${height[r]} = ${units(added)}.`
        : `Nothing to the right is taller than ${height[r]}, so rightMax = ${rightMax} and no water sits on this bar.`, label);
      r--;
    }
    bars.pointer('l', l).pointer('r', r).range(l, r);
  }

  bars.keep(l, 'done').range(null);
  yield v.frame(19, `The pointers met on the tallest bar, which holds no water. Total trapped: ${units(water)}.`, 'aha');
  return water;
};

export default trace;
