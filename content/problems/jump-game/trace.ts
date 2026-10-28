import type { TraceFn } from '@viz';

const trace: TraceFn<{ nums: number[] }> = function* ({ nums }, v) {
  const n = nums.length;
  const arr = v.array('nums  (longest jump from i)', nums);
  const vars = v.vars();
  let reach = 0;
  let grown = false;
  let labelled = false;
  let frames = 0;
  const room = () => frames++ < 1500;
  const showReach = () => {
    const edge = Math.min(reach, n - 1);
    arr.range(0, edge).pointer('reach', edge);
  };

  vars.set('reach', reach).mark('reach', 'active');
  showReach();
  yield v.frame(3, 'The shaded zone holds every index you can stand on, and reach is its right edge. At the start you can only stand on index 0.');

  for (let i = 0; i < n; i++) {
    vars.set('i', i);
    if (i > reach) {
      arr.pointer('i', i).keep(i, 'bad');
      for (let k = i + 1; k < n; k++) arr.keep(k, 'muted');
      vars.mark('reach', 'bad');
      yield v.frame(
        5,
        `i = ${i} is past reach = ${reach}. Every index you can stand on is at most ${reach}, and none of them jumps farther, so index ${i} can never be reached.`,
      );
      yield v.frame(6, `The last index ${n - 1} lies beyond the gap too, so return false.`, 'aha');
      return false;
    }

    if (room()) {
      arr.pointer('i', i).mark(i, 'active');
      vars.mark('i', 'active');
      yield v.frame(5, `i = ${i} ≤ reach = ${reach}, so index ${i} is reachable and you may jump from it.`);
    }

    const far = i + nums[i];
    const old = reach;
    reach = Math.max(reach, far);
    arr.keep(i, 'done');
    if (!room()) continue;

    arr.pointer('i', i).mark(i, 'active');
    for (let k = i + 1; k <= Math.min(far, n - 1); k++) arr.mark(k, 'compare');
    showReach();
    vars.set('reach', reach).mark('reach', reach > old ? 'found' : 'compare');
    let note: string;
    const landing = far === i + 1 ? `index ${far}` : `any index from ${i + 1} to ${far}`;
    if (old >= n - 1) {
      note = `The zone already covers the last index, so index ${i} can't change the answer. The loop simply runs to the end.`;
    } else if (nums[i] === 0) {
      note = reach > i
        ? `nums[${i}] = 0, so index ${i} can't move. That costs nothing: the zone already extends to ${reach}, so some earlier index jumps over it.`
        : `nums[${i}] = 0 and the zone ends right here, so nothing can get past index ${i}.`;
    } else if (reach > old) {
      note = !grown
        ? `From ${i} you can land on ${landing}, because a jump may be shorter than the maximum. So the zone grows to ${reach} and stays one unbroken block.`
        : `From ${i} the farthest landing is ${far}, beyond the old reach ${old}, so the zone grows to ${reach}.`;
      grown = true;
    } else {
      note = `From ${i} the farthest landing is ${far}, which is already inside the zone (reach = ${old}). Nothing changes.`;
    }
    if (reach >= n - 1 && old < n - 1) note += ` The zone now covers the last index ${n - 1}.`;
    const label = !labelled && i > 0 ? 'insight' : undefined;
    if (label) labelled = true;
    yield v.frame(8, note, label);
  }

  arr.pointer('i', null).keep(n - 1, 'found');
  vars.mark('reach', 'found');
  yield v.frame(10, `Every index up to ${n - 1} was inside the zone when the scan reached it, so the last index is reachable: return true.`, 'aha');
  return true;
};

export default trace;
