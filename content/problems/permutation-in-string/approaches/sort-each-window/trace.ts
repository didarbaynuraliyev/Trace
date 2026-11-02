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

function* run({ s1, s2 }: { s1: string; s2: string }, v: Viz): Generator<Frame, boolean, void> {
  const m = s1.length;
  const pattern = v.array('target  (sorted s1)', s1.split(''), { style: 'chars' });
  const text = v.array('s2', s2.split(''), { style: 'chars' });
  const winArr = v.array('win  (copied & sorted)', [], { style: 'chars' });
  const vars = v.vars();

  if (m > s2.length) {
    yield v.frame(5, `s1 (length ${m}) is longer than s2 (length ${s2.length}), so return false.`);
    return false;
  }

  const target = s1.split('').sort();
  pattern.setAll(target);
  let sorts = 1;
  vars.set('window sorts', sorts);
  yield v.frame(8, `Sort s1 once into "${target.join('')}". Now copy and sort every length-${m} window of s2.`);

  for (let i = 0; i <= s2.length - m; i++) {
    const raw = s2.slice(i, i + m);
    const win = raw.split('').sort();
    sorts++;
    text.pointer('i', i).range(i, i + m - 1);
    winArr.setAll(win);
    vars.set('window sorts', sorts).mark('window sorts', 'bad');

    if (win.join('') === target.join('')) {
      for (let k = i; k < i + m; k++) text.keep(k, 'found');
      for (let k = 0; k < m; k++) winArr.keep(k, 'found');
      yield v.frame(13, `Window "${raw}" sorts to "${win.join('')}", matching "${target.join('')}" → return true.`, 'aha');
      return true;
    }

    for (let k = 0; k < m; k++) winArr.mark(k, win[k] === target[k] ? 'compare' : 'bad');
    text.mark(i, 'bad');
    yield v.frame(
      12,
      `Window "${raw}" copied and sorted into "${win.join('')}" ≠ "${target.join('')}"—all that sorting work is discarded before sliding by 1.`,
    );
  }

  text.pointer('i', null).range(null);
  yield v.frame(16, `Sorted ${sorts - 1} windows of length ${m}; none matched "${target.join('')}".`, 'aha');
  return false;
}

const trace: TraceFn<{ s1: string; s2: string }> = (input, v) => capped(run(input, v));

export default trace;
