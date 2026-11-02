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

function* run({ s, k }: { s: string; k: number }, v: Viz): Generator<Frame, number, void> {
  const n = s.length;
  const chars = v.array('s', s.split(''), { style: 'chars' });
  const vars = v.vars();
  const counts = v.map('counts  (reset for every start i)');
  let best = 0;
  let bestI = 0;
  let substrings = 0;

  vars.set('k', k).set('best', 0).set('substrings', 0);
  yield v.frame(3, `Check every substring s[i..j] (${(n * (n + 1)) / 2} substrings), recounting from scratch for each start i.`);

  for (let i = 0; i < n; i++) {
    counts.clear();
    const freq: Record<string, number> = {};
    let maxFreq = 0;
    for (let j = i; j < n; j++) {
      const ch = s[j];
      freq[ch] = (freq[ch] ?? 0) + 1;
      maxFreq = Math.max(maxFreq, freq[ch]);
      const len = j - i + 1;
      const changes = len - maxFreq;
      substrings++;

      counts.set(ch, freq[ch]).mark(ch, 'active');
      chars.pointer('i', i).pointer('j', j).range(i, j);
      vars.set('maxFreq', maxFreq).set('changes', changes).set('substrings', substrings).mark('substrings', 'active');

      if (changes <= k) {
        if (len > best) {
          best = len;
          bestI = i;
          chars.mark(j, 'found');
          vars.set('best', best).mark('best', 'found');
          yield v.frame(12, `"${s.slice(i, j + 1)}": len ${len} − maxFreq ${maxFreq} = ${changes} ≤ ${k} → new best ${best}.`);
        } else {
          chars.mark(j, 'active');
          yield v.frame(11, `"${s.slice(i, j + 1)}": ${changes} change${changes === 1 ? '' : 's'} ≤ ${k}, valid (len ${len} ≤ best ${best}).`);
        }
      } else {
        chars.mark(j, 'bad');
        vars.mark('changes', 'bad');
        yield v.frame(11, `"${s.slice(i, j + 1)}": needs ${changes} > ${k} changes, invalid.`);
      }
    }
    chars.keep(i, 'done');
  }

  chars.pointer('i', null).pointer('j', null).range(bestI, bestI + best - 1);
  for (let idx = 0; idx < n; idx++) chars.keep(idx, idx >= bestI && idx < bestI + best ? 'found' : null);
  vars.mark('substrings', 'active');
  yield v.frame(16, `Tested all ${substrings} substrings; longest fixable substring has length ${best}.`, 'aha');
  return best;
}

const trace: TraceFn<{ s: string; k: number }> = (input, v) => capped(run(input, v));

export default trace;
