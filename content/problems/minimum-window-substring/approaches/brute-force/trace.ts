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

function* run({ s, t }: { s: string; t: string }, v: Viz): Generator<Frame, string, void> {
  const chars = v.array('s', s.split(''), { style: 'chars' });
  const vars = v.vars();
  const targetMap = v.map('target  (t counts)');
  const winMap = v.map('window  (reset per start i)');

  const target: Record<string, number> = {};
  for (const c of t) {
    target[c] = (target[c] ?? 0) + 1;
    targetMap.set(c, target[c]);
  }
  const need = Object.keys(target).length;
  let bestLeft = 0;
  let bestLength = Infinity;
  let scans = 0;

  vars.set('need', need).set('best', 'none').set('scans', 0);
  yield v.frame(5, `Count t (${need} distinct character${need === 1 ? '' : 's'}). Now extend right from every start index i.`);

  for (let i = 0; i < s.length; i++) {
    winMap.clear();
    const win: Record<string, number> = {};
    let have = 0;

    for (let j = i; j < s.length; j++) {
      const c = s[j];
      scans++;
      chars.pointer('i', i).pointer('j', j).range(i, j);
      vars.set('scans', scans).mark('scans', 'active');

      if (c in target) {
        win[c] = (win[c] ?? 0) + 1;
        winMap.set(c, win[c]).mark(c, 'active');
        if (win[c] === target[c]) have++;
      }

      if (have === need) {
        const len = j - i + 1;
        if (len < bestLength) {
          bestLeft = i;
          bestLength = len;
          for (let k = i; k <= j; k++) chars.mark(k, 'found');
          vars.set('best', `"${s.slice(i, j + 1)}"`).mark('best', 'found');
          yield v.frame(25, `Start ${i}: "${s.slice(i, j + 1)}" covers t in length ${len} → new shortest. Stop extending i=${i}.`);
        } else {
          chars.mark(j, 'compare');
          yield v.frame(23, `Start ${i}: "${s.slice(i, j + 1)}" covers t, but length ${len} ≥ best (${bestLength}).`);
        }
        break;
      }

      chars.mark(j, i > 0 ? 'bad' : 'active');
      yield v.frame(
        19,
        `Start ${i}, j=${j} ('${c}'): ${have}/${need} distinct characters covered${j === s.length - 1 ? '—hit end of s with no match.' : '.'}`,
      );
    }
    chars.keep(i, 'done');
  }

  chars.pointer('i', null).pointer('j', null);
  if (bestLength === Infinity) {
    chars.range(null);
    yield v.frame(32, `After ${scans} character reads across all starts, no substring covered t → return "".`, 'aha');
    return '';
  }
  const ans = s.slice(bestLeft, bestLeft + bestLength);
  for (let k = 0; k < s.length; k++) chars.keep(k, k >= bestLeft && k < bestLeft + bestLength ? 'found' : null);
  chars.range(bestLeft, bestLeft + bestLength - 1);
  yield v.frame(32, `Shortest window is "${ans}" after ${scans} character reads (re-scanning overlapping suffixes).`, 'aha');
  return ans;
}

const trace: TraceFn<{ s: string; t: string }> = (input, v) => capped(run(input, v));

export default trace;
