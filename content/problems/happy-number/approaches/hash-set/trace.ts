import type { TraceFn } from '@viz';

const digitsOf = (x: number) => String(x).split('').map(Number);
const next = (x: number) => digitsOf(x).reduce((sum, d) => sum + d * d, 0);
const explain = (x: number) => `${digitsOf(x).map((d) => `${d}²`).join(' + ')} = ${next(x)}`;
const numbers = (k: number) => `${k} number${k === 1 ? '' : 's'}`;

const trace: TraceFn<{ n: number }> = function* ({ n }, v) {
  const seq: number[] = [n];
  const arr = v.array('the sequence  (each number is the digit-square sum of the one before)', seq);
  const vars = v.vars();
  const seen = v.set('seen');
  const stored = new Set<number>();

  arr.pointer('n', 0);
  vars.set('n', n).set('numbers stored', 0);
  yield v.frame(
    3,
    'An empty set. The walk will remember every number it visits, so it can tell when it comes back to one it has already seen.',
  );

  let at = 0;
  let current = n;
  while (current !== 1 && !stored.has(current)) {
    arr.mark(at, 'active');
    yield v.frame(
      4,
      stored.size === 0
        ? `n = ${current} is not 1, and the set is empty, so ${current} has not been seen: keep walking`
        : `n = ${current} is not 1 and not in seen yet: this is its first visit`,
    );

    stored.add(current);
    seen.add(current).mark(current, 'active');
    arr.keep(at, 'done').mark(at, 'active');
    vars.set('numbers stored', stored.size).mark('numbers stored', 'active');
    yield v.frame(
      5,
      stored.size === 1
        ? `Remember ${current}. The set grows by one number on every step of the walk.`
        : `Remember ${current}. The set now holds ${numbers(stored.size)}.`,
    );

    const previous = current;
    current = next(previous);
    seq.push(current);
    arr.push(current);
    at++;
    arr.pointer('n', at).mark(at, 'active');
    vars.set('n', current);
    yield v.frame(6, `n = next(${previous}) = ${explain(previous)}`);
  }

  if (current === 1) {
    arr.mark(at, 'found');
    vars.mark('n', 'found');
    yield v.frame(
      4,
      at === 0 ? 'n is already 1, so the loop never starts' : 'n = 1, so the loop stops. next(1) = 1² = 1, so the walk would stay at 1 forever.',
    );
    vars.mark('numbers stored', 'active');
    yield v.frame(
      8,
      `Return true: ${n} is happy. The set holds ${numbers(stored.size)}, where Floyd's two pointers keep only two ints.`,
    );
    return true;
  }

  const first = seq.indexOf(current);
  arr.keep(first, 'compare').mark(at, 'bad');
  seen.keep(current, 'bad');
  vars.mark('n', 'bad');
  yield v.frame(
    4,
    `${current} is already in seen: the walk has come back to it. Each number has only one next number, so from here the same loop repeats forever, and 1 is not in it.`,
  );
  vars.mark('numbers stored', 'active');
  yield v.frame(
    8,
    `n is not 1, so return false, after storing ${numbers(stored.size)}. Floyd's two pointers find the same loop with two ints and no set.`,
  );
  return false;
};

export default trace;
