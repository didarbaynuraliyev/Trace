import type { TraceFn } from '@viz';

const FRAME_BUDGET = 1500;
const CELL_BUDGET = 40_000_000;
const frameBudget = (cells: number) => Math.max(200, Math.min(FRAME_BUDGET, Math.floor(CELL_BUDGET / Math.max(1, cells))));

const trace: TraceFn<{ nums: number[] }> = function* ({ nums }, v) {
  const n = nums.length;
  const arr = v.array('nums  (longest jump from i)', nums);
  const level = v.array('jumps[j]  (set when j is first seen)', nums.map(() => null));
  const queue = v.queue('queue');
  const vars = v.vars();
  let budget = frameBudget(3 * n);
  let skipped = false;
  const live = () => {
    if (budget-- > 0) return true;
    if (!skipped) {
      skipped = true;
      while (queue.length > 0) queue.popBack();
    }
    return false;
  };
  const jumps = new Array<number>(n).fill(0);
  const pending: number[] = [0];
  let head = 0;
  let maxSeen = 0;
  let checks = 0;
  let wasted = 0;

  queue.push(0);
  level.set(0, 0).keep(0, 'found');
  vars.set('checks', 0).set('already seen', 0);
  yield v.frame(8, 'A plain BFS: index 0 is seen with 0 jumps and queued. Each index taken from the queue scans every landing spot of its jump and queues the ones not seen yet.');

  let explainedWaste = false;
  while (head < pending.length) {
    const i = pending[head++];
    const shown = live();
    if (shown) queue.shift();
    if (i === n - 1) {
      if (skipped) for (let k = head; k < pending.length; k++) queue.push(pending[k]);
      vars.set('i', i).set('checks', checks).set('already seen', wasted).mark('checks', 'active');
      arr.pointer('i', i).mark(i, 'found');
      level.mark(i, 'found');
      yield v.frame(
        12,
        `${skipped ? 'The animation skipped some steps, but the counters are exact. ' : ''}The last index comes out of the queue with jumps = ${jumps[i]}. BFS takes indices in order of jumps, so that is the minimum: return ${jumps[i]}. The scans made ${checks} check${checks === 1 ? '' : 's'}, ${wasted} of them on indices already seen. At n = 2·10⁵ with jumps of 5·10⁴ to 10⁵, that is about 10¹⁰ checks.`,
      );
      return jumps[i];
    }
    if (shown) {
      vars.set('i', i);
      arr.pointer('i', i).mark(i, 'active');
      level.mark(i, 'active');
      yield v.frame(10, `Take index ${i} (${jumps[i]} jump${jumps[i] === 1 ? '' : 's'} away) from the front of the queue. It isn't the last index, so scan its landing spots.`);
    }
    const hi = Math.min(n - 1, i + nums[i]);
    const firstNew = Math.max(i + 1, maxSeen + 1);
    const again = Math.max(0, Math.min(hi, maxSeen) - i);
    const fresh = Math.max(0, hi - firstNew + 1);
    checks += Math.max(0, hi - i);
    wasted += again;
    for (let j = firstNew; j <= hi; j++) {
      jumps[j] = jumps[i] + 1;
      pending.push(j);
      if (!skipped) queue.push(j);
      level.set(j, jumps[j]);
    }
    maxSeen = Math.max(maxSeen, hi);
    arr.keep(i, 'done');
    if (!shown || !live()) continue;

    vars.set('i', i).set('checks', checks).set('already seen', wasted);
    arr.pointer('i', i).mark(i, 'active');
    for (let j = i + 1; j <= hi; j++) level.mark(j, j >= firstNew ? 'compare' : 'bad');
    if (again > 0) vars.mark('already seen', 'bad');
    let note: string;
    if (hi <= i) {
      note = `nums[${i}] = 0: index ${i} can't jump, so nothing is queued.`;
    } else {
      const span = hi === i + 1 ? `index ${hi}` : `indices ${i + 1} to ${hi}`;
      const parts: string[] = [];
      if (fresh > 0) parts.push(`${fresh} new, queued with ${jumps[i] + 1} jump${jumps[i] + 1 === 1 ? '' : 's'}`);
      if (again > 0) parts.push(`${again} already seen (red), checked for nothing`);
      note = `The scan from ${i} covers ${span}: ${parts.join('; ')}.`;
      if (again > 0 && !explainedWaste) {
        explainedWaste = true;
        note += ' Neighbouring indices have overlapping ranges, so the same spots get scanned again and again.';
      }
    }
    yield v.frame(15, note);
  }
  return -1;
};

export default trace;
