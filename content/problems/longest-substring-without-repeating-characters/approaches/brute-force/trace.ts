import type { TraceFn } from '@viz';

const trace: TraceFn<{ s: string }> = function* ({ s }, v) {
  const n = s.length;
  const chars = v.array('s', s.split(''), { style: 'chars' });
  const vars = v.vars();
  const seen = v.set('seen  (characters in s[start..end])');
  const quote = (c: string) => `'${c}'`;
  const text = (lo: number, hi: number) => `"${s.slice(lo, hi + 1)}"`;
  let best = 0;
  let bestStart = 0;
  let checks = 0;

  vars.set('best', best).set('checks', checks);
  yield v.frame(3, 'Try every start. From each one, grow the substring to the right until a character repeats, and remember the longest run.');

  for (let start = 0; start < n; start++) {
    seen.clear();
    for (let i = 0; i < start; i++) chars.keep(i, 'muted');
    chars.pointer('start', start).pointer('end', null).range(null);
    vars.set('start', start);
    yield v.frame(
      5,
      start === 0
        ? 'Start at index 0 with an empty set.'
        : `Start over at index ${start} with an empty set. Everything checked from start ${start - 1} is thrown away, even though most of it overlaps.`,
    );

    for (let end = start; end < n; end++) {
      const c = s[end];
      checks++;
      chars.pointer('end', end).range(start, end);
      vars.set('end', end).set('checks', checks).mark('checks', 'active');

      if (seen.has(c)) {
        const earlier = s.indexOf(c, start);
        seen.mark(c, 'bad');
        chars.mark(earlier, 'bad').mark(end, 'bad');
        yield v.frame(
          8,
          `${quote(c)} is already in the set (index ${earlier}), so ${text(start, end)} has a repeat. Every longer substring from start ${start} has it too, so stop here.`,
        );
        break;
      }

      seen.add(c).mark(c, 'active');
      chars.mark(end, 'active');
      const length = end - start + 1;
      if (length > best) {
        best = length;
        bestStart = start;
        vars.set('best', best).mark('best', 'found');
        yield v.frame(12, `${quote(c)} is new, so add it. ${text(start, end)} has ${length} distinct ${length === 1 ? 'character' : 'characters'}, a new best.`);
      } else {
        yield v.frame(12, `${quote(c)} is new, so add it. ${text(start, end)} has length ${length}, not more than the best (${best}).`);
      }
    }
  }

  chars.pointer('start', null).pointer('end', null).range(null);
  if (best === 0) {
    yield v.frame(15, 'The string is empty, so the longest substring without repeats has length 0.');
    return best;
  }
  for (let i = 0; i < n; i++) chars.keep(i, i >= bestStart && i < bestStart + best ? 'found' : null);
  chars.range(bestStart, bestStart + best - 1);
  vars.mark('best', 'found').mark('checks', 'active');
  yield v.frame(
    15,
    `The longest is ${text(bestStart, bestStart + best - 1)}, so the answer is ${best}. It took ${checks} character checks for ${n} characters, because every start re-walks the run the previous start already walked.`,
  );
  return best;
};

export default trace;
