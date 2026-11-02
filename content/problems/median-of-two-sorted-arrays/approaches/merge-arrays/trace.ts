import type { TraceFn } from '@viz';

const LIMIT = 1500;

const trace: TraceFn<{ nums1: number[]; nums2: number[] }> = function* ({ nums1, nums2 }, v) {
  const m = nums1.length;
  const n = nums2.length;
  const total = m + n;
  const arr1 = v.array('nums1', nums1);
  const arr2 = v.array('nums2', nums2);
  const mergedArr = v.array('merged', new Array<number | null>(total).fill(null));
  const vars = v.vars();

  const merged = new Array<number>(total);
  let i = 0;
  let j = 0;
  let k = 0;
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

  vars.set('m', m).set('n', n).set('total', total).set('copied', 0);
  const f0 = emit(5, `Allocate an int[${total}] buffer and merge all ${total} elements in sorted order.`);
  if (f0) yield f0;

  const showCopy = (val: number, fromArr: 1 | 2, line: number) => {
    if (capped) return null;
    const pastMedian = k > Math.floor(total / 2);
    mergedArr.set(k, val).pointer('k', k).mark(k, pastMedian ? 'bad' : 'active').keep(k, pastMedian ? 'bad' : 'done');
    arr1.pointer('i', i < m ? i : null);
    arr2.pointer('j', j < n ? j : null);
    if (fromArr === 1) arr1.keep(i - 1, 'done');
    else arr2.keep(j - 1, 'done');
    vars.set('copied', k + 1);
    if (pastMedian) vars.mark('copied', 'bad');
    return emit(
      line,
      pastMedian
        ? `merged[${k}] = ${val}: already past index ${Math.floor(total / 2)}, so copying the right tail is pure wasted work.`
        : `merged[${k}] = ${val} (from nums${fromArr}).`,
    );
  };

  while (i < m && j < n) {
    if (nums1[i] <= nums2[j]) {
      const val = nums1[i++];
      merged[k] = val;
      const f = showCopy(val, 1, 11);
      k++;
      if (f) yield f;
    } else {
      const val = nums2[j++];
      merged[k] = val;
      const f = showCopy(val, 2, 13);
      k++;
      if (f) yield f;
    }
  }
  while (i < m) {
    const val = nums1[i++];
    merged[k] = val;
    const f = showCopy(val, 1, 17);
    k++;
    if (f) yield f;
  }
  while (j < n) {
    const val = nums2[j++];
    merged[k] = val;
    const f = showCopy(val, 2, 20);
    k++;
    if (f) yield f;
  }

  mergedArr.pointer('k', null);
  const mid = Math.floor(total / 2);
  if (total % 2 === 1) {
    const ans = merged[mid];
    mergedArr.keep(mid, 'found').mark(mid, 'found');
    vars.set('median', ans).mark('median', 'found');
    yield v.frame(24, `Odd total (${total}): median is merged[${mid}] = ${ans}.`, 'aha');
    return ans;
  }

  const ans = (merged[mid - 1] + merged[mid]) / 2;
  mergedArr.keep(mid - 1, 'found').keep(mid, 'found').mark([mid - 1, mid], 'found');
  vars.set('median', ans).mark('median', 'found');
  yield v.frame(26, `Even total (${total}): median is (merged[${mid - 1}] + merged[${mid}]) / 2 = (${merged[mid - 1]} + ${merged[mid]}) / 2.0 = ${ans}.`, 'aha');
  return ans;
};

export default trace;
