import type { TraceFn } from '@viz';

const FRAME_BUDGET = 1500;
const CELL_BUDGET = 40_000_000;
const frameBudget = (cells: number) => Math.max(200, Math.min(FRAME_BUDGET, Math.floor(CELL_BUDGET / Math.max(1, cells))));

const trace: TraceFn<{ nums: number[] }> = function* ({ nums }, v) {
  const n = nums.length;
  const arr = v.array('nums  (longest jump from i)', nums);
  const marks = v.array('reachable', nums.map(() => null));
  const vars = v.vars();
  let budget = frameBudget(2 * n);
  const live = () => budget-- > 0;
  let reach = 0;
  let writes = 0;
  let wasted = 0;

  marks.set(0, '✓').keep(0, 'found');
  vars.set('writes', 0).set('already marked', 0);
  yield v.frame(5, 'reachable[] gets one flag per index. You start on index 0, so only it is marked. Every reachable index will mark all the indices it can land on.');

  let explainedWaste = false;
  for (let i = 0; i < n; i++) {
    const shown = live();
    if (i > reach) {
      if (shown) {
        vars.set('i', i);
        arr.pointer('i', i).mark(i, 'muted');
        marks.mark(i, 'muted');
        yield v.frame(8, `reachable[${i}] is false: no earlier index lands here, so index ${i} marks nothing.`);
      }
      continue;
    }
    const hi = Math.min(n - 1, i + nums[i]);
    const firstNew = Math.max(i + 1, reach + 1);
    const again = Math.max(0, Math.min(hi, reach) - i);
    const fresh = Math.max(0, hi - firstNew + 1);
    writes += Math.max(0, hi - i);
    wasted += again;
    for (let j = firstNew; j <= hi; j++) marks.set(j, '✓').keep(j, 'found');
    reach = Math.max(reach, hi);
    if (!shown) continue;

    vars.set('i', i).set('writes', writes).set('already marked', wasted);
    arr.pointer('i', i).mark(i, 'active');
    marks.mark(i, 'active');
    for (let j = i + 1; j <= hi; j++) marks.mark(j, j >= firstNew ? 'compare' : 'bad');
    if (again > 0) vars.mark('already marked', 'bad');
    let note: string;
    if (hi <= i) {
      note = nums[i] === 0
        ? `Index ${i} is reachable, but nums[${i}] = 0, so it can't move and marks nothing.`
        : `Index ${i} is the last index, so there is nothing after it to mark.`;
    } else {
      const span = hi === i + 1 ? `index ${hi}` : `indices ${i + 1} to ${hi}`;
      const parts: string[] = [];
      if (fresh > 0) parts.push(`${fresh} new`);
      if (again > 0) parts.push(`${again} already marked (red), written again for nothing`);
      note = `Index ${i} is reachable and jumps up to ${nums[i]}, so the inner loop marks ${span}: ${parts.join(', ')}.`;
      if (again > 0 && !explainedWaste) {
        explainedWaste = true;
        note += ' Each reachable index pays for its whole jump range, even where earlier indices already covered it.';
      }
    }
    yield v.frame(hi > i ? 11 : 10, note);
  }

  const answer = reach >= n - 1;
  arr.pointer('i', null);
  marks.mark(n - 1, answer ? 'found' : 'bad');
  vars.set('i', n - 1).set('writes', writes).set('already marked', wasted).mark('writes', 'active');
  yield v.frame(
    14,
    `${budget < 0 ? 'The animation skipped some steps, but the counters are exact. ' : ''}reachable[${n - 1}] is ${answer}, so return ${answer}. That took ${writes} write${writes === 1 ? '' : 's'}, ${wasted} of them repeats. With 2·10⁵ indices that each jump up to 10⁵, the stress test needs about 1.5·10¹⁰ writes, while the greedy scan only remembers the farthest index.`,
  );
  return answer;
};

export default trace;
