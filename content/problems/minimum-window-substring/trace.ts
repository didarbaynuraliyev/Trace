import type { TraceFn } from '@viz';

const trace: TraceFn<{ s: string; t: string }> = function* ({ s, t }, v) {
  const chars = v.array('s', s.split(''), { style: 'chars' });
  const vars = v.vars();
  const targetMap = v.map('target  (letter → count in t)');
  const windowMap = v.map('window  (letter → count in window)');
  const target: Record<string, number> = {};
  const window: Record<string, number> = {};
  const text = (lo: number, hi: number) => `"${s.slice(lo, hi + 1)}"`;
  let labelled = false;

  for (const c of t.split('')) {
    target[c] = (target[c] ?? 0) + 1;
    targetMap.set(c, target[c]).mark(c, 'active');
    yield v.frame(5, `Count the letters of t: target[${c}] = ${target[c]}.`);
  }

  const need = Object.keys(target).length;
  let have = 0;
  let bestLeft = 0;
  let bestLength = Infinity;
  let left = 0;
  vars.set('have', have).set('need', need).set('best', 'none yet').mark('need', 'active');
  yield v.frame(
    9,
    `t has ${need} distinct letter${need === 1 ? '' : 's'}, so need = ${need}. have counts how many of them the window covers in full; the window is valid when have = need.`,
  );

  for (let right = 0; right < s.length; right++) {
    const c = s[right];
    vars.set('left', left).set('right', right);
    chars.pointer('left', left).pointer('right', right).range(left, right).mark(right, 'active');

    if (c in target) {
      window[c] = (window[c] ?? 0) + 1;
      windowMap.set(c, window[c]).mark(c, 'active');
      if (window[c] === target[c]) {
        have++;
        windowMap.mark(c, 'found');
        vars.set('have', have).mark('have', 'active');
        const what = target[c] === 1 ? `the '${c}'` : `all ${target[c]} copies of '${c}'`;
        yield v.frame(18, `'${c}' enters. The window now has ${what} that t needs, so '${c}' is covered: have = ${have} of ${need}.`);
      } else if (window[c] < target[c]) {
        yield v.frame(
          16,
          `'${c}' enters: ${window[c]} of the ${target[c]} copies of '${c}' that t needs. Not enough yet, so have stays ${have}.`,
        );
      } else {
        yield v.frame(
          16,
          `'${c}' enters, but '${c}' was already covered (${window[c]} now, ${target[c]} needed). An extra copy doesn't change have.`,
        );
      }
    } else {
      yield v.frame(15, `'${c}' isn't in t, so it only makes the window longer.`);
    }

    while (have === need) {
      const length = right - left + 1;
      if (length < bestLength) {
        bestLeft = left;
        bestLength = length;
        for (let i = left; i <= right; i++) chars.mark(i, 'found');
        vars.set('best', text(left, right)).mark('best', 'found');
        yield v.frame(24, `have = need, so ${text(left, right)} covers all of t. Length ${length} is the shortest so far: record it.`);
      } else {
        yield v.frame(22, `have = need, so ${text(left, right)} is valid, but length ${length} doesn't beat the best (${bestLength}).`);
      }

      const out = s[left];
      chars.keep(left, 'muted').mark(left, 'compare');
      left++;
      chars.pointer('left', left).range(left <= right ? left : null, right);
      vars.set('left', left).mark('left', 'active');
      if (!(out in target)) {
        yield v.frame(33, `Try a shorter window: drop '${out}'. It isn't in t, so the window stays valid.`);
        continue;
      }
      window[out]--;
      windowMap.set(out, window[out]);
      if (window[out] < target[out]) {
        have--;
        windowMap.mark(out, 'bad');
        vars.set('have', have).mark('have', 'bad');
        const label = labelled ? undefined : 'insight';
        labelled = true;
        const remaining = window[out] === 0 ? `No '${out}' is left` : `Only ${window[out]} of the ${target[out]} needed '${out}' are left`;
        yield v.frame(
          30,
          `Try a shorter window: drop '${out}'. ${remaining}, so the window is no longer valid (have = ${have}). Grow on the right again.`,
          label,
        );
      } else {
        windowMap.mark(out, 'compare');
        yield v.frame(
          28,
          `Try a shorter window: drop '${out}'. The window still has ${window[out]} '${out}', enough for t, so it stays valid.`,
        );
      }
    }
  }

  chars.pointer('left', null).pointer('right', null);
  if (bestLength === Infinity) {
    chars.range(null);
    vars.mark('have', 'bad');
    yield v.frame(36, `have never reached need = ${need}: no window of s covers t, so the answer is "".`);
    return '';
  }
  const bestRight = bestLeft + bestLength - 1;
  for (let i = 0; i < s.length; i++) chars.keep(i, i >= bestLeft && i <= bestRight ? 'found' : null);
  chars.range(bestLeft, bestRight);
  vars.mark('best', 'found');
  yield v.frame(36, `The shortest window that covers t is ${text(bestLeft, bestRight)} (indices ${bestLeft} to ${bestRight}).`);
  return s.slice(bestLeft, bestRight + 1);
};

export default trace;
