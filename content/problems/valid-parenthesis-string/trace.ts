import type { TraceFn } from '@viz';

const trace: TraceFn<{ s: string }> = function* ({ s }, v) {
  const n = s.length;
  let top = 1;
  let peak = 0;
  for (const c of s) {
    peak += c === ')' ? -1 : 1;
    if (peak < 0) break;
    top = Math.max(top, peak);
  }

  const chars = v.array('s', s.split(''), { style: 'chars' });
  const counts = v.array('possible numbers of unclosed "("', Array.from({ length: top + 1 }, (_, k) => k));
  const vars = v.vars();
  let lo = 0;
  let hi = 0;
  let labelled = false;
  let stars = 0;
  let frames = 0;
  const room = () => frames++ < 1500;
  const showRange = () => {
    if (hi < 0) {
      counts.range(null).pointer('lo', null).pointer('hi', null);
      return;
    }
    const from = Math.max(lo, 0);
    counts.range(from, hi).pointer('lo', from).pointer('hi', hi);
  };

  vars.set('lo', lo).set('hi', hi);
  showRange();
  yield v.frame(
    4,
    'Every way of choosing the stars gives some number of "(" still waiting to be closed. lo and hi are the smallest and largest of those numbers. Before reading anything, only 0 is possible.',
  );

  for (let i = 0; i < n; i++) {
    const c = s[i];
    const pl = lo;
    const ph = hi;
    let line: number;
    let note: string;
    if (c === '(') {
      lo++;
      hi++;
      line = 8;
      note = `'(' opens one more bracket in every scenario, so the whole range shifts up to [${lo}, ${hi}].`;
    } else if (c === ')') {
      lo--;
      hi--;
      line = 11;
      note = `')' closes one bracket in every scenario, so the whole range shifts down to [${lo}, ${hi}].`;
    } else {
      lo--;
      hi++;
      line = 14;
      const before = pl === ph ? `the single count ${pl}` : `every count from ${pl} to ${ph}`;
      note = `'*' can be ')' (−1), nothing (0) or '(' (+1). Applied to ${before}, that makes every count from ${lo} to ${hi} possible, with no gaps. So the range widens instead of branching.`;
      stars++;
    }
    if (room()) {
      chars.pointer('i', i).mark(i, 'active');
      vars.set('lo', lo).set('hi', hi).mark('lo', lo < 0 ? 'bad' : 'active').mark('hi', hi < 0 ? 'bad' : 'active');
      showRange();
      const label = c === '*' && !labelled ? 'insight' : undefined;
      if (label) labelled = true;
      yield v.frame(line, note, label);
    }

    if (hi < 0) {
      chars.pointer('i', i).keep(i, 'bad');
      vars.mark('hi', 'bad');
      showRange();
      yield v.frame(
        16,
        stars > 0
          ? `hi = ${hi}: even if every star so far had been '(', this ')' would have nothing to close. No scenario survives.`
          : `hi = ${hi}: there are no stars to help, and this ')' has nothing to close.`,
      );
      yield v.frame(17, 'Return false.', 'aha');
      return false;
    }

    if (lo < 0) {
      lo = 0;
      if (room()) {
        vars.set('lo', lo).mark('lo', 'active');
        showRange();
        yield v.frame(
          19,
          `A count of −1 would mean a ')' with nothing to close, so those scenarios are dead. ${hi === 0 ? 'Only the scenario with 0 open is' : `The ones from 0 to ${hi} are`} still alive: lo = 0.`,
        );
      }
    }
    chars.keep(i, 'done');
  }

  chars.pointer('i', null);
  if (lo === 0) {
    counts.mark(0, 'found');
    vars.mark('lo', 'found');
    yield v.frame(21, `0 is inside the final range [0, ${hi}]: some choice of stars closes every bracket. Return true.`, 'aha');
    return true;
  }
  for (let k = lo; k <= hi; k++) counts.mark(k, 'bad');
  vars.mark('lo', 'bad');
  yield v.frame(21, `Even the best choice of stars leaves ${lo} "(" unclosed, since 0 is outside [${lo}, ${hi}]. Return false.`, 'aha');
  return false;
};

export default trace;
