import type { Frame, TraceFn } from '@viz';

const LIMIT = 1500;

const trace: TraceFn<{ nums: number[]; k: number }> = function* ({ nums, k }, v) {
  const arr = v.array('nums', nums);
  const vars = v.vars();

  const used = new Array<boolean>(nums.length).fill(false);
  let scans = 0;
  let answer = 0;
  let frames = 0;

  const emit = function* (line: number, note: string): Generator<Frame, void, void> {
    if (frames < LIMIT) {
      frames++;
      yield v.frame(line, note);
    }
  };

  vars.set('k', k).set('round', 0).set('array scans', 0);
  yield* emit(3, `Scan all ${nums.length} positions k = ${k} separate times to peel off the maximum one by one`);

  for (let round = 0; round < k; round++) {
    let bestIdx = -1;
    vars.set('round', round + 1);

    for (let i = 0; i < nums.length; i++) {
      scans++;
      if (!used[i] && (bestIdx === -1 || nums[i] > nums[bestIdx])) {
        bestIdx = i;
      }
    }

    vars.set('array scans', scans).mark('array scans', round > 0 ? 'bad' : 'active');
    for (let i = 0; i < nums.length; i++) {
      if (i !== bestIdx && !used[i] && round > 0) arr.mark(i, 'bad');
    }
    used[bestIdx] = true;
    answer = nums[bestIdx];
    arr.pointer('bestIdx', bestIdx).keep(bestIdx, round === k - 1 ? 'found' : 'muted').mark(bestIdx, round === k - 1 ? 'found' : 'active');
    vars.set('answer', answer);
    yield* emit(
      13,
      `Round ${round + 1}/${k}: full scan of ${nums.length} slots picks nums[${bestIdx}] = ${answer} (${scans} slot checks so far)`,
    );
  }

  arr.pointer('bestIdx', null);
  if (scans > nums.length) vars.mark('array scans', 'bad');
  yield v.frame(
    15,
    `Return ${answer} (${scans} slot checks = n · k; at n = 10⁵ and k = 5·10⁴ that is 5·10⁹ checks → TLE)`,
  );
  return answer;
};

export default trace;
