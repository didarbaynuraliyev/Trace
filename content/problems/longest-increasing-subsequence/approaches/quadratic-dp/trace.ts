import type { TraceFn } from '@viz';

const FRAME_BUDGET = 1500;

const trace: TraceFn<{ nums: number[] }> = function* ({ nums }, v) {
  const n = nums.length;
  const arr = v.array('nums', nums);
  const lens = v.array('len[i]  (longest increasing subsequence that ends at nums[i])', new Array<null>(n).fill(null));
  const vars = v.vars();
  const len = new Array<number>(n).fill(0);
  let budget = FRAME_BUDGET;
  const live = () => budget-- > 0;
  let best = 0;
  let comparisons = 0;
  vars.set('best', 0).set('comparisons', 0);
  yield v.frame(
    4,
    'len[i] will be the length of the longest increasing subsequence that ends exactly at nums[i]. It extends the best one ending at some earlier, smaller number.',
  );

  const tails: number[] = [];
  const place = (x: number) => {
    let lo = 0;
    let hi = tails.length;
    while (lo < hi) {
      const mid = (lo + hi) >>> 1;
      if (tails[mid] < x) lo = mid + 1;
      else hi = mid;
    }
    tails[lo] = x;
    return lo;
  };

  let explainedSkip = false;
  let skipped = false;
  for (let i = 0; i < n; i++) {
    const slot = place(nums[i]);
    if (budget <= 0) {
      skipped = true;
      len[i] = slot + 1;
      lens.set(i, len[i]).keep(i, 'done');
      comparisons += i;
      best = Math.max(best, len[i]);
      arr.keep(i, 'done');
      continue;
    }
    len[i] = 1;
    lens.set(i, 1);
    arr.pointer('i', i).pointer('j', null);
    lens.pointer('i', i).pointer('j', null);
    if (live()) {
      arr.mark(i, 'active');
      lens.mark(i, 'active');
      yield v.frame(
        7,
        i === 0
          ? `nums[0] = ${nums[0]} on its own is an increasing subsequence of length 1, and nothing comes before it.`
          : `len[${i}] starts at 1: nums[${i}] = ${nums[i]} alone. Now compare it with every earlier number.`,
      );
    }

    for (let j = 0; j < i; j++) {
      comparisons++;
      const smaller = nums[j] < nums[i];
      const longer = smaller && len[j] + 1 > len[i];
      const before = len[i];
      if (longer) {
        len[i] = len[j] + 1;
        lens.set(i, len[i]);
      }
      if (!live()) continue;
      vars.set('comparisons', comparisons);
      arr.pointer('j', j).mark(i, 'active').mark(j, smaller ? 'compare' : 'bad');
      lens.pointer('j', j).mark(i, longer ? 'found' : 'active').mark(j, smaller ? 'compare' : 'bad');
      vars.mark('comparisons', 'active');
      if (longer) {
        yield v.frame(10, `${nums[j]} < ${nums[i]}, so nums[${i}] can extend the subsequence ending at nums[${j}]: len[${j}] + 1 = ${len[i]} beats ${before}.`);
      } else if (smaller) {
        yield v.frame(9, `${nums[j]} < ${nums[i]}, but len[${j}] + 1 = ${len[j] + 1} is no better than ${len[i]}. Keep it.`);
      } else {
        yield v.frame(
          9,
          explainedSkip
            ? `${nums[j]} ≥ ${nums[i]}: can't come right before it.`
            : `${nums[j]} ≥ ${nums[i]}, so a subsequence ending at nums[${j}] can't continue with ${nums[i]}. The comparison was still paid for.`,
        );
        explainedSkip = true;
      }
    }

    const improved = len[i] > best;
    best = Math.max(best, len[i]);
    vars.set('best', best);
    if (live()) {
      arr.pointer('j', null).mark(i, 'active');
      lens.pointer('j', null).mark(i, improved ? 'found' : 'active');
      if (improved) vars.mark('best', 'found');
      yield v.frame(
        13,
        i === 0
          ? `best = ${best} so far.`
          : `len[${i}] = ${len[i]} after ${i} comparison${i === 1 ? '' : 's'}. ${improved ? `A new longest: best = ${best}.` : `best stays ${best}.`}`,
      );
    }
    arr.keep(i, 'done');
    lens.keep(i, 'done');
  }

  arr.pointer('i', null).pointer('j', null);
  lens.pointer('i', null).pointer('j', null);
  vars.set('best', best).set('comparisons', comparisons);
  vars.mark('best', 'found').mark('comparisons', 'active');
  yield v.frame(
    15,
    `${skipped || budget < 0 ? 'The animation skipped later steps, which repeat the same pattern. ' : ''}The answer is ${best}, after ${comparisons} comparisons: n·(n − 1)/2 for n = ${n}. At n = 10⁵ that is about 5·10⁹, while the best approach needs about 1.7·10⁶ binary-search steps.`,
  );
  return best;
};

export default trace;
