import type { TraceFn } from '@viz';

const FRAME_BUDGET = 1500;
const CELL_BUDGET = 40_000_000;
const frameBudget = (cells: number) => Math.max(200, Math.min(FRAME_BUDGET, Math.floor(CELL_BUDGET / Math.max(1, cells))));
const plural = (k: number, word: string) => `${k} ${word}${k === 1 ? '' : 's'}`;

const trace: TraceFn<{ s: string }> = function* ({ s }, v) {
  const n = s.length;
  const chars = v.array('s', s.split(''), { style: 'chars' });
  const times = v.array('times s[j] was compared', new Array<number>(n).fill(0));
  const vars = v.vars();
  const sizes = v.array('sizes', []);
  const counted = new Array<number>(n).fill(0);
  const result: number[] = [];
  let budget = frameBudget(3 * n);
  const live = () => budget-- > 0;
  let comparisons = 0;

  vars.set('start', 0).set('comparisons', 0);
  yield v.frame(
    4,
    'No table of last copies this time. Each letter in the current piece scans everything after the piece to find how far its copies reach.',
  );

  let start = 0;
  while (start < n) {
    let end = start;
    vars.set('start', start).set('end', end);
    if (live()) {
      chars.pointer('i', null).pointer('j', null).pointer('end', end).range(start, end).mark(start, 'active');
      yield v.frame(6, `A new piece starts at ${start}. For now it ends there too: end = ${end}.`);
    }

    for (let i = start; i <= end; i++) {
      const from = end + 1;
      const before = end;
      const matches: number[] = [];
      for (let j = from; j < n; j++) {
        comparisons++;
        counted[j]++;
        if (s[j] === s[i]) {
          end = j;
          matches.push(j);
        }
      }
      const scanned = n - from;
      vars.set('i', i).set('end', end).set('comparisons', comparisons);
      if (!live()) continue;

      const range = Array.from({ length: scanned }, (_, k) => from + k);
      for (const j of range) times.set(j, counted[j]).keep(j, counted[j] > 1 ? 'bad' : null);
      chars.pointer('i', i).pointer('j', null).pointer('end', before).range(start, before).mark(i, 'active');
      if (scanned === 0) {
        yield v.frame(8, `'${s[i]}' at ${i}: end = ${before} is already the last index, so there is nothing after the piece to scan.`);
        continue;
      }
      chars.mark(range, 'compare');
      times.mark(range, 'active');
      vars.mark('comparisons', 'active');
      if (matches.length === 0) {
        yield v.frame(
          9,
          `'${s[i]}' at ${i}: compare it with all ${plural(scanned, 'position')} after end = ${before}. None is another '${s[i]}', so end stays ${before}. ${scanned} comparison${scanned === 1 ? '' : 's'} to learn nothing.`,
        );
        continue;
      }
      chars.mark(matches, 'found');
      yield v.frame(
        9,
        `'${s[i]}' at ${i}: compare it with all ${plural(scanned, 'position')} after end = ${before}. Another '${s[i]}' sits at ${matches.join(', ')}.`,
      );
      chars.pointer('end', end).range(start, end).mark(i, 'active').mark(end, 'found');
      vars.mark('end', 'active');
      yield v.frame(
        10,
        `The last copy found is at ${end}, so the piece must stretch to end = ${end}. The scan always runs to the end of the string, because only then is it sure it saw the last '${s[i]}'.`,
      );
    }

    const size = end - start + 1;
    result.push(size);
    if (live()) {
      for (let k = start; k <= end; k++) chars.keep(k, result.length % 2 === 1 ? 'found' : 'done');
      chars.pointer('i', null).pointer('j', null).pointer('end', end).range(start, end);
      sizes.push(size).mark(result.length - 1, 'found');
      vars.set('end', end).mark('end', 'found');
      const piece = s.slice(start, end + 1);
      yield v.frame(
        14,
        `i passed end = ${end}: every letter of "${piece}" was checked against the rest of the string, and none appears later. Cut the piece, size ${size}, and start the next one at ${end + 1}.`,
      );
    } else {
      sizes.push(size);
    }
    start = end + 1;
  }

  let most = 0;
  for (let j = 0; j < n; j++) {
    times.set(j, counted[j]).keep(j, counted[j] > 1 ? 'bad' : null);
    most = Math.max(most, counted[j]);
  }
  chars.pointer('i', null).pointer('j', null).pointer('end', null).range(null);
  vars.set('comparisons', comparisons).mark('comparisons', 'active');
  yield v.frame(
    17,
    `${budget < 0 ? 'The animation skipped some steps, but the counts are exact. ' : ''}The pieces are [${result.join(', ')}], after ${plural(comparisons, 'comparison')}${
      most > 1 ? `; some positions were compared ${most} times` : ''
    }. The best approach reads each position twice, ${2 * n} steps here, by remembering every letter's last index in a 26-entry table. At n = 500 the rescans can reach about 1.2·10⁵ comparisons.`,
  );
  return result;
};

export default trace;
