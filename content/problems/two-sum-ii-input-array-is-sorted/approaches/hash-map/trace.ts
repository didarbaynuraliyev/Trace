import type { TraceFn } from '@viz';

const trace: TraceFn<{ numbers: number[]; target: number }> = function* ({ numbers, target }, v) {
  const arr = v.array('numbers', numbers);
  const vars = v.vars();
  const seen = v.map('seen  (value → 1-based pos)');
  vars.set('target', target).set('stored', 0);
  yield v.frame(3, 'Treat numbers like an unsorted array: remember each value and its 1-based position in a hash map.');

  for (let i = 0; i < numbers.length; i++) {
    const need = target - numbers[i];
    arr.pointer('i', i).mark(i, 'active');
    vars.set('need', need).mark('need', 'active');
    yield v.frame(5, `At position ${i + 1} (${numbers[i]}): partner must be ${target} − (${numbers[i]}) = ${need}.`);

    if (seen.has(need)) {
      const prev = seen.get(need) as number;
      arr.keep([prev - 1, i], 'found');
      seen.mark(need, 'found');
      yield v.frame(
        8,
        `${need} is in seen at position ${prev}, so return [${prev}, ${i + 1}]. It took ${seen.size} map entries of extra memory.`,
        'aha',
      );
      return [prev, i + 1];
    }

    seen.set(numbers[i], i + 1).mark(numbers[i], 'active');
    arr.keep(i, 'done');
    vars.set('stored', seen.size).mark('stored', 'bad');
    yield v.frame(
      10,
      `${need} is not in seen yet, so store ${numbers[i]} → ${i + 1} (${seen.size} stored—O(n) extra space).`,
    );
  }

  arr.pointer('i', null);
  yield v.frame(12, 'No pair matched.');
  return [];
};

export default trace;
