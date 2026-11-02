import type { TraceFn } from '@viz';

interface Input {
  ops: string[];
  args: (number | number[])[][];
}

const ordinal = (k: number) =>
  `${k}${k % 100 >= 11 && k % 100 <= 13 ? 'th' : (['th', 'st', 'nd', 'rd'][k % 10] ?? 'th')}`;

const trace: TraceFn<Input> = function* ({ ops, args }, v) {
  const k = args[0][0] as number;
  const nums = args[0][1] as number[];
  const calls = v.array('calls', ops.map((op, i) => (i === 0 ? 'new' : `${op}(${args[i][0]})`)));
  const input = v.array('nums  (seen by the constructor)', nums);
  const list = v.array('sorted  (every value seen, ascending)', []);
  const vars = v.vars();
  const sorted: number[] = [];
  const out: (number | null)[] = [null];
  let shifted = 0;

  vars.set('k', k).set('values shifted', shifted);
  calls.pointer('op', 0).mark(0, 'active');
  yield v.frame(
    6,
    k === 1
      ? 'Keep every value in a list sorted in ascending order. Then the largest always sits at the end.'
      : `Keep every value in a list sorted in ascending order. Then the ${ordinal(k)} largest always sits ${k} positions from the end.`,
  );

  for (let i = 0; i < nums.length; i++) {
    sorted.push(nums[i]);
    list.push(nums[i]).mark(sorted.length - 1, 'active');
    input.pointer('num', i).mark(i, 'active');
    yield v.frame(8, `Copy ${nums[i]} into the list.`);
    input.keep(i, 'done');
  }
  input.pointer('num', null);

  sorted.sort((a, b) => a - b);
  list.setAll(sorted);
  yield v.frame(
    10,
    sorted.length === 0
      ? 'Nothing to sort yet. From now on every add keeps the list sorted by itself.'
      : `Sort the starting values once. From now on every add keeps the list sorted by inserting in the right place.`,
  );
  calls.keep(0, 'done');

  for (let op = 1; op < ops.length; op++) {
    const val = args[op][0] as number;
    calls.pointer('op', op).mark(op, 'active');
    let lo = 0;
    let hi = sorted.length;
    vars.set('val', val).set('lo', lo).set('hi', hi);
    list.pointer('lo', lo).pointer('hi', hi < sorted.length ? hi : null).range(hi > lo ? lo : null, hi - 1);
    yield v.frame(
      15,
      sorted.length === 0
        ? `The list is empty, so ${val} simply goes at index 0.`
        : `Binary search for the first value ≥ ${val}: that is where ${val} goes. The spot is somewhere in [${lo}, ${hi}].`,
    );

    while (lo < hi) {
      const mid = Math.floor((lo + hi) / 2);
      list.pointer('mid', mid).mark(mid, 'compare');
      if (sorted[mid] < val) {
        lo = mid + 1;
        vars.set('lo', lo).mark('lo', 'active');
        list.pointer('lo', lo < sorted.length ? lo : null).range(hi > lo ? lo : null, hi - 1);
        yield v.frame(19, `sorted[${mid}] = ${sorted[mid]} < ${val}, so ${val} goes to its right: lo = ${lo}.`);
      } else {
        hi = mid;
        vars.set('hi', hi).mark('hi', 'active');
        list.pointer('hi', hi).range(hi > lo ? lo : null, hi - 1);
        yield v.frame(21, `sorted[${mid}] = ${sorted[mid]} ≥ ${val}, so ${val} goes at ${mid} or to its left: hi = ${mid}.`);
      }
      list.pointer('mid', null);
    }

    const moved = sorted.length - lo;
    sorted.splice(lo, 0, val);
    shifted += moved;
    list.setAll(sorted).range(null).pointer('lo', null).pointer('hi', null).mark(lo, 'active');
    vars.set('values shifted', shifted).mark('values shifted', 'active');
    yield v.frame(
      24,
      moved === 0
        ? `Insert ${val} at index ${lo}, the end. Nothing has to move this time.`
        : `Insert ${val} at index ${lo}. ${moved === 1 ? 'The 1 value after it shifts' : `The ${moved} values after it each shift`} one slot right. Finding the spot was fast; this shift is O(n).`,
    );

    const at = sorted.length - k;
    const answer = sorted[at];
    out.push(answer);
    list.range(at, sorted.length - 1).pointer('size − k', at).mark(at, 'found');
    vars.set('returned', answer).mark('returned', 'found');
    yield v.frame(
      25,
      k === 1
        ? `Return the last value, ${answer}: in ascending order the largest comes last.`
        : `The ${k} largest are the last ${k} values. The smallest of them, ${answer} at index ${sorted.length} − ${k} = ${at}, is the ${ordinal(k)} largest.`,
    );
    list.pointer('size − k', null).range(null);
    calls.keep(op, 'done');
  }

  vars.mark('values shifted', 'active');
  yield v.frame(
    25,
    `${ops.length - 1} adds shifted ${shifted} value${shifted === 1 ? '' : 's'} in total, and the list keeps every value ever seen. The heap keeps only ${k} and never shifts a whole list.`,
  );
  return out;
};

export default trace;
