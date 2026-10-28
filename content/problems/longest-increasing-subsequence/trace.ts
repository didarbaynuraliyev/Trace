import type { Frame, TraceFn } from '@viz';

const LIMIT = 1500;

const trace: TraceFn<{ nums: number[] }> = function* ({ nums }, v) {
  const n = nums.length;
  const arr = v.array('nums', nums);
  const tailsView = v.array('tails[k]  (smallest last value of an increasing subsequence of length k + 1)', []);
  const lens = v.array('len[i]  (longest increasing subsequence that ends at nums[i])', new Array<null>(n).fill(null));
  const vars = v.vars();
  const tails: number[] = [];
  const len: number[] = [];
  let size = 0;
  let shown = 0;
  let labelled = false;
  const step = function* (line: number, note: string, label?: string): Generator<Frame, void, void> {
    if (shown >= LIMIT) return;
    shown++;
    yield v.frame(line, note, label);
  };
  const bounds = (lo: number, hi: number) => {
    tailsView.pointer('lo', lo).pointer('hi', hi);
    if (lo < hi) tailsView.range(lo, hi - 1);
    else tailsView.range(null);
  };

  vars.set('size', 0);
  yield* step(4, 'tails[k] will hold the smallest value that can end an increasing subsequence of length k + 1. The number of tails is the best length so far.');

  for (let idx = 0; idx < n; idx++) {
    const x = nums[idx];
    let lo = 0;
    let hi = size;
    arr.pointer('i', idx).mark(idx, 'active');
    vars.set('x', x).set('lo', lo).set('hi', hi).set('mid', '—').mark('x', 'active');
    bounds(lo, hi);
    yield* step(
      7,
      size === 0
        ? `tails is empty, so x = ${x} starts a subsequence of length 1.`
        : idx === 1
          ? `Binary search tails[${lo}..${hi}) for the first tail ≥ ${x}. Tails are sorted, and that slot is where ${x} belongs.`
          : `x = ${x}: binary search tails[${lo}..${hi}) for the first tail ≥ ${x}.`,
    );

    while (lo < hi) {
      const mid = (lo + hi) >>> 1;
      const t = tails[mid];
      tailsView.pointer('mid', mid).mark(mid, 'compare');
      arr.mark(idx, 'active');
      vars.set('mid', mid);
      if (t < x) {
        lo = mid + 1;
        vars.set('lo', lo).mark('lo', 'active');
        bounds(lo, hi);
        yield* step(11, `tails[${mid}] = ${t} < ${x}: ${x} can follow a subsequence of length ${mid + 1}, so its slot is further right. lo = ${lo}.`);
      } else {
        hi = mid;
        vars.set('hi', hi).mark('hi', 'active');
        bounds(lo, hi);
        yield* step(13, `tails[${mid}] = ${t} ≥ ${x}: ${x} can't follow it, so the slot is ${mid} or further left. hi = ${hi}.`);
      }
    }

    tailsView.pointer('mid', null).range(null);
    len.push(lo + 1);
    lens.set(idx, lo + 1).mark(idx, 'found');
    if (lo === size) {
      tails.push(x);
      size++;
      tailsView.push(x).mark(lo, 'found');
      vars.set('size', size).mark('size', 'found');
      yield* step(
        18,
        size === 1
          ? `${x} becomes tails[0]: a subsequence of length 1. size = 1.`
          : `${x} is larger than every tail, so it extends the longest subsequence: size = ${size}, and len[${idx}] = ${lo + 1}.`,
      );
    } else {
      const old = tails[lo];
      tails[lo] = x;
      tailsView.set(lo, x).mark(lo, 'active');
      const insight: boolean = !labelled;
      labelled = true;
      yield* step(
        16,
        `${x} replaces tails[${lo}] = ${old}. A subsequence of length ${lo + 1} can now end at the smaller ${x}, which leaves more room for later numbers. len[${idx}] = ${lo + 1}.`,
        insight ? 'insight' : undefined,
      );
    }
    arr.keep(idx, 'done');
    lens.keep(idx, 'done');
  }

  if (shown >= LIMIT) v.frame(null, '');
  const picked: number[] = [];
  let need = size;
  let last = Infinity;
  for (let idx = n - 1; idx >= 0 && need > 0; idx--) {
    if (len[idx] === need && nums[idx] < last) {
      picked.unshift(idx);
      last = nums[idx];
      need--;
    }
  }
  for (let idx = 0; idx < n; idx++) arr.keep(idx, null);
  arr.pointer('i', null).keep(picked, 'found');
  tailsView.pointer('lo', null).pointer('hi', null);
  vars.mark('size', 'found');
  yield v.frame(
    21,
    `The answer is size = ${size}. tails is only a summary, not always a real subsequence, but len[] leads back to one: ${picked.map((k) => nums[k]).join(', ')}.`,
  );
  return size;
};

export default trace;
