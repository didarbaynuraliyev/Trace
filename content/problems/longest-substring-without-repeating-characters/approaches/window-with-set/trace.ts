import type { TraceFn } from '@viz';

const trace: TraceFn<{ s: string }> = function* ({ s }, v) {
  const n = s.length;
  const chars = v.array('s', s.split(''), { style: 'chars' });
  const vars = v.vars();
  const window = v.set('window  (characters in s[left..right])');
  const quote = (c: string) => `'${c}'`;
  const text = (lo: number, hi: number) => `"${s.slice(lo, hi + 1)}"`;
  let left = 0;
  let best = 0;
  let bestLeft = 0;
  let steps = 0;

  vars.set('left', left).set('best', best).set('left steps', steps);
  yield v.frame(5, 'Grow a window [left, right] that never holds a repeat. The set contains exactly the characters inside it.');

  for (let right = 0; right < n; right++) {
    const c = s[right];
    vars.set('right', right);
    chars.pointer('left', left).pointer('right', right).range(left, right).mark(right, 'active');

    if (window.has(c)) {
      const earlier = s.indexOf(c, left);
      window.mark(c, 'bad');
      chars.mark(earlier, 'bad').mark(right, 'bad');
      yield v.frame(
        8,
        `${quote(c)} is already in the window, at index ${earlier}. The set only knows that it is there, not where, so left has to crawl forward until that copy is gone.`,
      );

      let crawled = 0;
      while (window.has(c)) {
        const out = s[left];
        window.delete(out);
        left++;
        steps++;
        crawled++;
        for (let i = 0; i < left; i++) chars.keep(i, 'muted');
        chars.pointer('left', left).range(left, right).mark(left - 1, 'done').mark(right, 'active');
        if (left <= earlier) chars.mark(earlier, 'bad');
        vars.set('left', left).set('left steps', steps).mark('left steps', 'active');
        yield v.frame(
          10,
          out === c
            ? `Remove ${quote(out)} from index ${left - 1}: that was the old copy. left is now ${left}.`
            : `Remove ${quote(out)} from index ${left - 1} and step left to ${left}. The old ${quote(c)} is still inside, so this step was forced but useless.`,
        );
      }

      vars.mark('left', 'active');
      yield v.frame(
        8,
        `${quote(c)} is no longer in the set, so stop. That took ${crawled} ${crawled === 1 ? 'step' : 'steps'}. Knowing the old index, the best approach jumps left to ${left} at once.`,
      );
    } else {
      yield v.frame(8, `${quote(c)} is not in the window, so adding it can't create a repeat.`);
    }

    window.add(c).mark(c, 'active');
    chars.mark(right, 'active');
    yield v.frame(12, `Add ${quote(c)} to the set. The window ${text(left, right)} has no repeats.`);

    const length = right - left + 1;
    if (length > best) {
      best = length;
      bestLeft = left;
      vars.set('best', best).mark('best', 'found');
      yield v.frame(13, `The window has ${length} distinct ${length === 1 ? 'character' : 'characters'}, a new best.`);
    } else {
      yield v.frame(13, `The window has length ${length}, not more than the best (${best}).`);
    }
  }

  chars.pointer('left', null).pointer('right', null).range(null);
  if (best === 0) {
    yield v.frame(15, 'The string is empty, so the longest substring without repeats has length 0.');
    return best;
  }
  for (let i = 0; i < n; i++) chars.keep(i, i >= bestLeft && i < bestLeft + best ? 'found' : null);
  chars.range(bestLeft, bestLeft + best - 1);
  vars.mark('best', 'found').mark('left steps', 'active');
  yield v.frame(
    15,
    `The longest window is ${text(bestLeft, bestLeft + best - 1)}, so the answer is ${best}. right moved ${n} times and left ${steps} times: at most 2n steps, so this is still linear.`,
  );
  return best;
};

export default trace;
