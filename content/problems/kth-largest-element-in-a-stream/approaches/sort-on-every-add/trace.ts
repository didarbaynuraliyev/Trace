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
  const list = v.array('values  (every value seen)', []);
  const vars = v.vars();
  const values: number[] = [];
  const out: (number | null)[] = [null];
  let sorted = 0;

  vars.set('k', k).set('values sorted', sorted);
  calls.pointer('op', 0).mark(0, 'active');
  yield v.frame(
    6,
    k === 1
      ? 'Keep every value in one list. Each add sorts the whole list again, and the largest is then at the end.'
      : `Keep every value in one list. Each add sorts the whole list again, and the ${ordinal(k)} largest is then ${k} positions from the end.`,
  );

  for (let i = 0; i < nums.length; i++) {
    values.push(nums[i]);
    list.push(nums[i]).mark(values.length - 1, 'active');
    input.pointer('num', i).mark(i, 'active');
    yield v.frame(8, `The constructor only stores ${nums[i]}. Nothing is sorted until the first add.`);
    input.keep(i, 'done');
  }
  input.pointer('num', null);
  calls.keep(0, 'done');

  for (let op = 1; op < ops.length; op++) {
    const val = args[op][0] as number;
    calls.pointer('op', op).mark(op, 'active');
    values.push(val);
    list.range(null).push(val).mark(values.length - 1, 'active');
    vars.set('val', val);
    yield v.frame(13, `Append ${val} at the end. The list is no longer sorted.`);

    values.sort((a, b) => a - b);
    sorted += values.length;
    const landed = values.lastIndexOf(val);
    list.setAll(values).mark(landed, 'active');
    vars.set('values sorted', sorted).mark('values sorted', 'active');
    yield v.frame(
      14,
      `Sort all ${values.length} values again so ${val} lands in place, at index ${landed}. Only one value is new, but every value is part of the sort.`,
    );

    const at = values.length - k;
    const answer = values[at];
    out.push(answer);
    list.range(at, values.length - 1).pointer('size − k', at).mark(at, 'found');
    vars.set('returned', answer).mark('returned', 'found');
    yield v.frame(
      15,
      k === 1
        ? `Return the last value, ${answer}: in ascending order the largest comes last.`
        : `The ${k} largest are the last ${k} values. The smallest of them, ${answer} at index ${values.length} − ${k} = ${at}, is the ${ordinal(k)} largest.`,
    );
    list.pointer('size − k', null);
    calls.keep(op, 'done');
  }

  vars.mark('values sorted', 'active');
  yield v.frame(
    15,
    `${ops.length - 1} adds pushed ${sorted} values through the sort. With 5·10⁴ starting values and 10⁵ adds, that is about 10¹⁰.`,
  );
  return out;
};

export default trace;
