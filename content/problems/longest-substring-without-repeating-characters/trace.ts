import type { TraceFn } from '@viz';

const trace: TraceFn<{ s: string }> = function* ({ s }, v) {
  const chars = v.array('s', s.split(''), { style: 'chars' });
  const vars = v.vars();
  const lastSeen = v.map('lastSeen  (char → last index)');
  const quote = (c: string) => `'${c}'`;
  const text = (lo: number, hi: number) => `"${s.slice(lo, hi + 1)}"`;
  let left = 0;
  let best = 0;
  let bestLeft = 0;
  let labelled = false;

  vars.set('left', left).set('best', best);
  yield v.frame(5, 'The window [left, right] starts empty. The map will remember the last index of every character it has passed.');

  for (let right = 0; right < s.length; right++) {
    const c = s[right];
    vars.set('right', right);
    chars.pointer('left', left).pointer('right', right).range(left, right).mark(right, 'active');
    const previous = lastSeen.has(c) ? (lastSeen.get(c) as number) : null;

    if (previous === null) {
      yield v.frame(9, `${quote(c)} has never been seen, so adding it can't create a repeat.`);
    } else if (previous >= left) {
      lastSeen.mark(c, 'bad');
      chars.mark(previous, 'bad').mark(right, 'bad');
      yield v.frame(
        9,
        `${quote(c)} was last seen at index ${previous}, inside the window. Any window that still contains index ${previous} would hold ${quote(c)} twice.`,
      );
      left = previous + 1;
      for (let i = 0; i < left; i++) chars.keep(i, 'muted');
      chars.pointer('left', left).range(left, right).mark(right, 'active');
      vars.set('left', left).mark('left', 'active');
      const label = labelled ? undefined : 'insight';
      labelled = true;
      yield v.frame(
        10,
        `So no start at or before ${previous} can work: the left edge jumps straight to ${left}. The window ${text(left, right)} has no repeats again.`,
        label,
      );
    } else {
      lastSeen.mark(c, 'compare');
      chars.mark(previous, 'compare');
      yield v.frame(
        9,
        `${quote(c)} was last seen at index ${previous}, but the window starts at ${left}. That copy already left the window, so it is stale and left stays put.`,
      );
    }

    lastSeen.set(c, right).mark(c, 'active');
    chars.mark(right, 'active');
    yield v.frame(12, `Remember that ${quote(c)} was last seen at index ${right}.`);

    const length = right - left + 1;
    if (length > best) {
      best = length;
      bestLeft = left;
      vars.set('best', best).mark('best', 'found');
      const noun = length === 1 ? 'character' : 'distinct characters';
      yield v.frame(13, `The window ${text(left, right)} has ${length} ${noun}, a new best.`);
    } else {
      yield v.frame(13, `The window ${text(left, right)} has length ${length}, not more than the best (${best}).`);
    }
  }

  chars.pointer('left', null).pointer('right', null).range(null);
  if (best === 0) {
    yield v.frame(15, 'The string is empty, so the longest substring without repeats has length 0.');
    return best;
  }
  for (let i = 0; i < s.length; i++) chars.keep(i, i >= bestLeft && i < bestLeft + best ? 'found' : null);
  chars.range(bestLeft, bestLeft + best - 1);
  vars.mark('best', 'found');
  yield v.frame(
    15,
    `The longest window without repeats is ${text(bestLeft, bestLeft + best - 1)} (indices ${bestLeft} to ${bestLeft + best - 1}), so the answer is ${best}.`,
  );
  return best;
};

export default trace;
