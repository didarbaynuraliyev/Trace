import type { Frame, TraceFn, Viz } from '@viz';

const LIMIT = 1500;

function* capped<R>(steps: Generator<Frame, R, void>): Generator<Frame, R, void> {
  let shown = 0;
  let last: Frame | null = null;
  for (;;) {
    const step = steps.next();
    if (step.done) {
      if (last) yield last;
      return step.value;
    }
    if (shown < LIMIT) {
      shown++;
      yield step.value;
    } else {
      last = step.value;
    }
  }
}

function* run({ numbers, target }: { numbers: number[]; target: number }, v: Viz): Generator<Frame, number[], void> {
  const n = numbers.length;
  const arr = v.array('numbers', numbers);
  const vars = v.vars();
  let checks = 0;
  vars.set('target', target).set('checks', 0);
  yield v.frame(3, `Try every pair i < j from left to right until numbers[i] + numbers[j] hits ${target}.`);

  for (let i = 0; i < n; i++) {
    for (let j = i + 1; j < n; j++) {
      const sum = numbers[i] + numbers[j];
      checks++;
      arr.pointer('i', i).pointer('j', j);
      vars.set('sum', sum).set('checks', checks).mark('sum', 'active').mark('checks', 'active');

      if (sum === target) {
        arr.keep([i, j], 'found');
        vars.mark('sum', 'found');
        yield v.frame(
          6,
          `${numbers[i]} + ${numbers[j]} = ${target} after ${checks} check${checks === 1 ? '' : 's'}. Return 1-based positions [${i + 1}, ${j + 1}].`,
          'aha',
        );
        return [i + 1, j + 1];
      }

      const overshot = sum > target;
      arr.mark(i, 'active').mark(j, overshot ? 'bad' : 'compare');
      yield v.frame(
        5,
        overshot
          ? `${numbers[i]} + ${numbers[j]} = ${sum} > ${target}. Because numbers is sorted, later j values are even larger, yet brute force keeps scanning.`
          : `${numbers[i]} + ${numbers[j]} = ${sum}, still below ${target}.`,
      );
    }
    arr.keep(i, 'done');
  }

  arr.pointer('i', null).pointer('j', null);
  yield v.frame(10, `Checked all ${checks} pairs without hitting ${target}.`);
  return [];
}

const trace: TraceFn<{ numbers: number[]; target: number }> = (input, v) => capped(run(input, v));

export default trace;
