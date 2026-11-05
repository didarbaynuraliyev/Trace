import type { Frame, TraceFn } from '@viz';

const LIMIT = 1500;

const trace: TraceFn<{ nums: number[]; k: number }> = function* ({ nums, k }, v) {
  const work = [...nums];
  const arr = v.array('nums  (3-way partitioned in place)', work);
  const vars = v.vars();

  const target = work.length - k;
  let lo = 0;
  let hi = work.length - 1;
  let comps = 0;
  let frames = 0;

  const emit = function* (line: number, note: string): Generator<Frame, void, void> {
    if (frames < LIMIT) {
      frames++;
      yield v.frame(line, note);
    }
  };

  const swap = (a: number, b: number) => {
    const tmp = work[a];
    work[a] = work[b];
    work[b] = tmp;
    arr.setAll([...work]);
  };

  vars.set('target (n−k)', target).set('lo', lo).set('hi', hi).set('comparisons', 0);
  yield* emit(3, `Seek ascending index target = ${work.length} − ${k} = ${target} via in-place 3-way partition`);

  while (lo <= hi) {
    const midIdx = (lo + hi) >>> 1;
    const pivot = work[midIdx];
    let lt = lo;
    let i = lo;
    let gt = hi;

    arr.range(lo, hi).pointer('lt', lt).pointer('i', i).pointer('gt', gt).mark(midIdx, 'compare');
    vars.set('pivot', pivot).set('lo', lo).set('hi', hi);
    yield* emit(7, `Window [${lo}..${hi}]: split into < ${pivot}, == ${pivot}, and > ${pivot}`);

    while (i <= gt) {
      comps++;
      vars.set('comparisons', comps);
      arr.pointer('lt', lt).pointer('i', i).pointer('gt', gt).mark(i, 'active');
      if (work[i] < pivot) {
        swap(lt, i);
        lt++;
        i++;
        yield* emit(13, `< ${pivot}: swap into left zone (lt=${lt}, i=${i})`);
      } else if (work[i] > pivot) {
        swap(i, gt);
        gt--;
        yield* emit(15, `> ${pivot}: swap into right zone (gt=${gt})`);
      } else {
        i++;
        yield* emit(17, `== ${pivot}: keep in equal middle zone (i=${i})`);
      }
    }

    arr.pointer('i', null).pointer('lt', lt).pointer('gt', gt);
    if (target < lt) {
      for (let idx = lt; idx <= hi; idx++) arr.keep(idx, 'muted');
      hi = lt - 1;
      yield* emit(21, `target ${target} < lt ${lt}: discard [${lt}..${work.length - 1}] and recurse left`);
    } else if (target > gt) {
      for (let idx = lo; idx <= gt; idx++) arr.keep(idx, 'muted');
      lo = gt + 1;
      yield* emit(23, `target ${target} > gt ${gt}: discard [0..${gt}] and recurse right`);
    } else {
      const ans = work[target];
      arr.range(null).pointer('lt', null).pointer('gt', null).pointer('target', target);
      arr.keep(target, 'found').mark(target, 'found');
      vars.set('answer', ans).mark('answer', 'found');
      yield v.frame(
        25,
        `target ${target} lies inside equal zone [${lt}..${gt}] → return ${ans} (${comps} comparisons; O(n) avg, O(n²) worst, mutates nums)`,
      );
      return ans;
    }
  }

  return -1;
};

export default trace;
