import type { TraceFn } from '@viz';

const LIMIT = 1500;

const trace: TraceFn<{ nums1: number[]; nums2: number[] }> = function* ({ nums1, nums2 }, v) {
  const m = nums1.length;
  const n = nums2.length;
  const total = m + n;
  const targetStep = Math.floor(total / 2);
  const arr1 = v.array('nums1', nums1);
  const arr2 = v.array('nums2', nums2);
  const vars = v.vars();

  let i = 0;
  let j = 0;
  let prev = 0;
  let curr = 0;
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

  vars.set('total', total).set('stepsNeeded', targetStep + 1).set('prev', '–').set('curr', '–');
  const f0 = emit(
    5,
    `Walk two pointers ${targetStep + 1} step${targetStep === 0 ? '' : 's'} to index ${targetStep} in sorted order, keeping only prev and curr in O(1) space.`,
  );
  if (f0) yield f0;

  for (let step = 0; step <= targetStep; step++) {
    prev = curr;
    const takeFirst = i < m && (j >= n || nums1[i] <= nums2[j]);
    if (takeFirst) {
      curr = nums1[i++];
      if (!capped) {
        arr1.pointer('i', i < m ? i : null).mark(i - 1, 'active').keep(i - 1, step >= targetStep - (total % 2 === 0 ? 1 : 0) ? 'found' : 'done');
        arr2.pointer('j', j < n ? j : null);
        vars.set('step', step).set('prev', step === 0 ? '–' : prev).set('curr', curr).mark('curr', 'active');
        const f = emit(13, `Step ${step}/${targetStep}: pick ${curr} from nums1[${i - 1}].`);
        if (f) yield f;
      }
    } else {
      curr = nums2[j++];
      if (!capped) {
        arr1.pointer('i', i < m ? i : null);
        arr2.pointer('j', j < n ? j : null).mark(j - 1, 'active').keep(j - 1, step >= targetStep - (total % 2 === 0 ? 1 : 0) ? 'found' : 'done');
        vars.set('step', step).set('prev', step === 0 ? '–' : prev).set('curr', curr).mark('curr', 'active');
        const f = emit(15, `Step ${step}/${targetStep}: pick ${curr} from nums2[${j - 1}].`);
        if (f) yield f;
      }
    }
  }

  if (total % 2 === 1) {
    vars.set('median', curr).mark('median', 'found');
    yield v.frame(19, `Odd total (${total}): stopped after ${targetStep + 1} steps with median = curr = ${curr}.`, 'aha');
    return curr;
  }

  const ans = (prev + curr) / 2;
  vars.set('median', ans).mark('median', 'found');
  yield v.frame(21, `Even total (${total}): median is (prev + curr) / 2.0 = (${prev} + ${curr}) / 2.0 = ${ans}.`, 'aha');
  return ans;
};

export default trace;
