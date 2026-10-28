import type { TraceFn } from '@viz';

const fmt = (x: number) => (x === -Infinity ? '−∞' : x === Infinity ? '+∞' : String(x));
const vals = (k: number) => `${k} value${k === 1 ? '' : 's'}`;

const trace: TraceFn<{ nums1: number[]; nums2: number[] }> = function* ({ nums1, nums2 }, v) {
  const swap = nums1.length > nums2.length;
  const a = swap ? nums2 : nums1;
  const b = swap ? nums1 : nums2;
  const arrA = v.array('nums1  (shaded: goes to the left half)', nums1);
  const arrB = v.array('nums2  (shaded: goes to the left half)', nums2);
  const cuts = v.array('cut i in nums1  (how many of its values go left)', []);
  const vars = v.vars();

  if (swap) {
    yield v.frame(3, `nums1 has ${vals(nums1.length)} and nums2 has ${vals(nums2.length)}. The search should run over the shorter array, so swap them.`);
    arrA.setAll(a);
    arrB.setAll(b);
    yield v.frame(4, `Called again with the arrays swapped: nums1 = [${a.join(', ')}] is now the shorter one.`);
  } else {
    yield v.frame(3, `nums1 (${vals(a.length)}) is not longer than nums2 (${b.length}), so the binary search runs over nums1.`);
  }

  const m = a.length;
  const n = b.length;
  const half = Math.floor((m + n + 1) / 2);
  vars.set('m', m).set('n', n).set('half', half).mark('half', 'active');
  yield v.frame(8, `The left half must hold half = (${m} + ${n} + 1) / 2 = ${vals(half)}. When the total is odd, it gets the extra one.`);

  let lo = 0;
  let hi = m;
  cuts.setAll(Array.from({ length: m + 1 }, (_, k) => k));
  const showCuts = () => {
    vars.set('lo', lo).set('hi', hi);
    cuts.pointer('lo', lo <= m ? lo : null).pointer('hi', hi >= 0 ? hi : null);
    if (lo <= hi) cuts.range(lo, hi);
    else cuts.range(null);
  };
  showCuts();
  yield v.frame(10, `If i values of nums1 go left, exactly ${half} − i must come from nums2. So one number, i, describes the whole split, ${m === 0 ? 'and with nums1 empty it can only be 0.' : `and it can be anything from 0 to ${m}.`}`);

  let labelled = false;
  while (lo <= hi) {
    const i = lo + Math.floor((hi - lo) / 2);
    const j = half - i;
    vars.set('i', i).set('j', j).mark('i', 'active').mark('j', 'active');
    cuts.pointer('i', i).mark(i, 'active');
    arrA.pointer('i', i);
    arrB.pointer('j', j);
    if (i > 0) arrA.range(0, i - 1);
    else arrA.range(null);
    if (j > 0) arrB.range(0, j - 1);
    else arrB.range(null);
    yield v.frame(13, `Try i = ${i}: take ${i} from nums1, so j = ${half} − ${i} = ${j} come from nums2. The shaded values form a left half of ${half}.`);

    const leftA = i > 0 ? a[i - 1] : -Infinity;
    const rightA = i < m ? a[i] : Infinity;
    const leftB = j > 0 ? b[j - 1] : -Infinity;
    const rightB = j < n ? b[j] : Infinity;
    vars.set('leftA', fmt(leftA)).set('rightA', fmt(rightA)).set('leftB', fmt(leftB)).set('rightB', fmt(rightB));
    if (i > 0) arrA.mark(i - 1, 'active');
    if (i < m) arrA.mark(i, 'active');
    if (j > 0) arrB.mark(j - 1, 'active');
    if (j < n) arrB.mark(j, 'active');
    yield v.frame(17, `Each array is sorted on its own, so only the values next to the cuts can be out of order: nums1 has ${fmt(leftA)} | ${fmt(rightA)}, nums2 has ${fmt(leftB)} | ${fmt(rightB)}. A missing side counts as −∞ or +∞.`);

    if (i > 0) arrA.mark(i - 1, 'active');
    if (j < n) arrB.mark(j, 'compare');
    vars.mark('leftA', 'active').mark('rightB', 'compare');
    if (leftA > rightB) {
      for (let k = i; k <= hi; k++) cuts.keep(k, 'muted');
      if (i > 0) arrA.mark(i - 1, 'bad');
      yield v.frame(18, `leftA = ${fmt(leftA)} > rightB = ${fmt(rightB)}: a left value is bigger than a right value. Too many values came from nums1.`);
      hi = i - 1;
      showCuts();
      vars.mark('hi', 'active');
      yield v.frame(19, `So every cut from i = ${i} upward is wrong too. Move the cut left: hi = i − 1 = ${hi}.`, labelled ? undefined : 'insight');
      labelled = true;
    } else {
      yield v.frame(18, `leftA = ${fmt(leftA)} ≤ rightB = ${fmt(rightB)}: nums1's left part fits before nums2's right part.`);
      if (j > 0) arrB.mark(j - 1, 'active');
      if (i < m) arrA.mark(i, 'compare');
      vars.mark('leftB', 'active').mark('rightA', 'compare');
      if (leftB > rightA) {
        for (let k = lo; k <= i; k++) cuts.keep(k, 'muted');
        if (j > 0) arrB.mark(j - 1, 'bad');
        yield v.frame(20, `leftB = ${fmt(leftB)} > rightA = ${fmt(rightA)}: ${fmt(leftB)} sits on the left but must come after ${fmt(rightA)}. Too few values came from nums1.`);
        lo = i + 1;
        showCuts();
        vars.mark('lo', 'active');
        yield v.frame(21, `So every cut from i = ${i} downward is wrong too. Move the cut right: lo = i + 1 = ${lo}.`, labelled ? undefined : 'insight');
        labelled = true;
      } else {
        cuts.keep(i, 'found');
        yield v.frame(20, `leftB = ${fmt(leftB)} ≤ rightA = ${fmt(rightA)} as well. Every shaded value is ≤ every unshaded one: this is the median split.`);
        const leftMax = Math.max(leftA, leftB);
        const rightMin = Math.min(rightA, rightB);
        vars.set('leftMax', fmt(leftMax)).set('rightMin', fmt(rightMin)).mark('leftMax', 'found');
        if (leftA === leftMax && i > 0) arrA.keep(i - 1, 'found');
        else if (j > 0) arrB.keep(j - 1, 'found');
        yield v.frame(23, `The largest left value is max(${fmt(leftA)}, ${fmt(leftB)}) = ${fmt(leftMax)}, and the smallest right value is min(${fmt(rightA)}, ${fmt(rightB)}) = ${fmt(rightMin)}.`);
        if ((m + n) % 2 === 1) {
          vars.set('median', leftMax).mark('median', 'found');
          yield v.frame(31, `The total of ${m + n} is odd, and the left half holds the extra one, so the median is leftMax = ${leftMax}.`, 'aha');
          return leftMax;
        }
        const median = (leftMax + rightMin) / 2;
        if (rightB === rightMin && j < n) arrB.keep(j, 'found');
        else if (i < m) arrA.keep(i, 'found');
        vars.set('median', median).mark('median', 'found').mark('rightMin', 'found');
        yield v.frame(33, `The total of ${m + n} is even, so the median is the average of the two middle values: (${leftMax} + ${rightMin}) / 2.0 = ${median}.`, 'aha');
        return median;
      }
    }
    cuts.pointer('i', null);
  }
  return 0;
};

export default trace;
