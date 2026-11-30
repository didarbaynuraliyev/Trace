import type { TraceFn } from '@viz';

const SHOWN_STARTS = 3;

const fmt = (x: number) => (x < 0 ? `(${x})` : `${x}`);
const block = (s: number, e: number) => (s === e ? `nums[${s}]` : `nums[${s}..${e}]`);

const trace: TraceFn<{ nums: number[]; k: number }> = function* ({ nums, k }, v) {
  const n = nums.length;
  const arr = v.array('nums', nums);
  const totals = v.array('prefix totals  (slot j = sum of the first j numbers)', [0, ...nums.map(() => null)]);
  const vars = v.vars();
  const prefixCount = v.map('prefixCount  (total → times seen)');
  const counts = new Map<number, number>([[0, 1]]);
  const slotsWith = new Map<number, number[]>([[0, [0]]]);

  vars.set('k', k);
  prefixCount.set(0, 1).mark(0, 'active');
  totals.mark(0, 'active');
  yield v.frame(
    4,
    'Slot 0 is the empty prefix: before any number the total is 0, and that has happened once. Seeding 0 → 1 lets blocks that start at index 0 be found.',
  );

  let prefix = 0;
  let count = 0;
  vars.set('prefix', prefix).set('count', count);
  yield v.frame(
    6,
    `A block nums[s..i] sums to (total after i) − (total in slot s). So at every i, look for earlier totals equal to prefix − ${fmt(k)}.`,
  );

  let labelled = false;
  for (let i = 0; i < n; i++) {
    const before = prefix;
    prefix += nums[i];
    arr.pointer('i', i).range(0, i).mark(i, 'active');
    totals.set(i + 1, prefix).mark(i + 1, 'active');
    vars.set('i', i).set('prefix', prefix).mark('prefix', 'active');
    yield v.frame(8, `prefix = ${before} + ${fmt(nums[i])} = ${prefix}, the sum of nums[0..${i}]. It fills slot ${i + 1}.`);

    const need = prefix - k;
    const matches = counts.get(need) ?? 0;
    vars.set('prefix − k', need).mark('prefix − k', 'active');
    if (matches === 0) {
      arr.range(null).mark(i, 'active');
      totals.mark(i + 1, 'active');
      yield v.frame(
        9,
        `No earlier total equals ${prefix} − ${fmt(k)} = ${need}, so no block ending at index ${i} sums to ${k}. count stays ${count}.`,
      );
    } else {
      const starts = (slotsWith.get(need) ?? []).slice(0, SHOWN_STARTS);
      for (let j = 0; j < starts.length; j++) {
        const s = starts[j];
        const last = j === starts.length - 1;
        arr.range(s, i).mark(i, 'active');
        totals.mark(starts, 'compare').mark(s, 'found').mark(i + 1, 'active');
        prefixCount.mark(need, 'found');
        const what = s === 0
          ? `Slot 0 is the empty prefix, so ${block(0, i)}, everything so far, sums to ${prefix} − 0 = ${k}.`
          : `Slot ${s} holds ${need}, the total before index ${s}. So ${block(s, i)} sums to ${prefix} − ${fmt(need)} = ${k}.`;
        let tally = '';
        if (last) {
          count += matches;
          vars.set('count', count).mark('count', 'found');
          const hidden = matches - starts.length;
          tally = matches === 1
            ? ` count = ${count}.`
            : ` ${need} was seen ${matches} times, so ${matches} blocks end here${hidden > 0 ? ` (${hidden} not shown)` : ''}: count += ${matches} → ${count}.`;
        }
        const label: string | undefined = labelled ? undefined : 'insight';
        labelled = true;
        yield v.frame(9, what + tally, label);
      }
    }

    const seenBefore = counts.get(prefix) ?? 0;
    counts.set(prefix, seenBefore + 1);
    const slots = slotsWith.get(prefix);
    if (slots) slots.push(i + 1);
    else slotsWith.set(prefix, [i + 1]);
    prefixCount.set(prefix, seenBefore + 1).mark(prefix, 'active');
    arr.range(null).keep(i, 'done');
    totals.mark(i + 1, 'active');
    yield v.frame(
      10,
      seenBefore === 0
        ? `Record ${prefix} → 1, a total seen for the first time. A later total of ${prefix + k} would pair with it.`
        : `${prefix} was seen before, so ${prefix} → ${seenBefore + 1}. Each occurrence is a different place where a later block can start.`,
    );
  }

  arr.pointer('i', null).range(null);
  vars.mark('count', 'found');
  yield v.frame(
    12,
    `Every index was the end of a block once, and the map told how many blocks end there. ${count} ${count === 1 ? 'block sums' : 'blocks sum'} to ${k}.`,
  );
  return count;
};

export default trace;
