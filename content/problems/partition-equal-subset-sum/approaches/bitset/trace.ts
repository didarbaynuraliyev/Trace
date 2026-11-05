import type { TraceFn } from '@viz';

const FRAME_BUDGET = 1500;

const trace: TraceFn<{ nums: number[] }> = function* ({ nums }, v) {
  const arr = v.array('nums', nums);
  const vars = v.vars();
  const total = nums.reduce((acc, x) => acc + x, 0);
  let budget = FRAME_BUDGET;
  const live = () => budget-- > 0;

  vars.set('total', total).mark('total', 'active');
  yield v.frame(7, `The numbers add up to ${total}. Two equal groups would each need half of that.`);
  if (total % 2 !== 0) {
    vars.mark('total', 'bad');
    yield v.frame(8, `${total} is odd, so it can't be split into two equal whole halves: return false.`);
    return false;
  }

  const target = total / 2;
  let sums = new Array<number>(total + 1).fill(0);
  sums[0] = 1;
  const bits = v.array('bit k of sums  (1 = some group of the numbers so far adds up to k)', sums);
  const shiftedRow = v.array('sums.shiftLeft(x)  (every reachable sum moved up by x)', new Array<null>(total + 1).fill(null));
  bits.keep(0, 'found').mark(0, 'active').pointer('target', target);
  vars.set('target', target);
  yield v.frame(
    10,
    `sums is one big number used as a row of ${total + 1} bits. It starts as 1: only bit 0 is set, because taking no numbers adds up to 0. Bit ${target} is the one that matters.`,
  );

  let wordOps = 0;
  let rowChecks = 0;
  for (let idx = 0; idx < nums.length; idx++) {
    const x = nums[idx];
    const shifted = new Array<number>(total + 1).fill(0);
    for (let k = 0; k + x <= total; k++) shifted[k + x] = sums[k];
    const words = Math.ceil((total + 1) / 32);
    wordOps += 2 * words;
    rowChecks += Math.max(0, target - x + 1);
    vars.set('x', x).set('word operations', wordOps);
    if (live()) {
      arr.pointer('x', idx).mark(idx, 'active');
      shiftedRow.setAll(shifted.map((b, k) => (k < x ? null : b)));
      for (let k = x; k <= total; k++) if (shifted[k]) shiftedRow.mark(k, 'compare');
      yield v.frame(
        12,
        `shiftLeft(${x}) moves every set bit k to k + ${x}: each group so far, plus this ${x}. It is a few machine-word operations, ${words === 1 ? 'one 32-bit word' : `about ${words} 32-bit words`} here, not one step per sum.`,
      );
    }

    const fresh: number[] = [];
    const next = sums.map((b, k) => {
      const bit = b | shifted[k];
      if (bit && !b) fresh.push(k);
      return bit;
    });
    sums = next;
    bits.setAll(sums);
    for (let k = 0; k <= total; k++) bits.keep(k, sums[k] ? 'found' : null);
    if (live()) {
      arr.pointer('x', idx).mark(idx, 'active');
      for (const k of fresh) bits.mark(k, 'active');
      if (sums[target]) bits.mark(target, 'found');
      yield v.frame(
        12,
        fresh.length === 0
          ? `OR adds nothing new: every sum ${x} could make was reachable already. The ${x} goes into a group or not, so the old bits stay.`
          : `OR keeps the old bits (groups without ${x}) and adds the shifted ones (groups with ${x}). New sums: ${fresh.slice(0, 12).join(', ')}${fresh.length > 12 ? ', …' : ''}.`,
      );
    }
    shiftedRow.setAll(new Array<null>(total + 1).fill(null));
    arr.keep(idx, 'done');
  }

  const answer = sums[target] === 1;
  arr.pointer('x', null);
  bits.mark(target, answer ? 'found' : 'bad');
  vars.mark('word operations', 'active');
  yield v.frame(
    14,
    `${budget < 0 ? 'The animation skipped the later numbers. ' : ''}testBit(${target}) is ${answer ? '1: some group adds up to the target, so the rest adds up to it too. Return true.' : '0: no group adds up to the target. Return false.'} Each number cost one shift and one OR over all ${total + 1} bits: about ${wordOps.toLocaleString('en-US')} word operations in all, where the boolean row makes ${rowChecks.toLocaleString('en-US')} separate checks.`,
  );
  return answer;
};

export default trace;
