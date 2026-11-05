import type { TraceFn } from '@viz';

const LIMIT = 1500;

function mismatch(piece: string): [number, number] | null {
  for (let lo = 0, hi = piece.length - 1; lo < hi; lo++, hi--) {
    if (piece[lo] !== piece[hi]) return [lo, hi];
  }
  return null;
}

const fmt = (xs: readonly string[]) => `[${xs.join(', ')}]`;
const listing = (xs: readonly number[]) => (xs.length < 2 ? xs.join('') : `${xs.slice(0, -1).join(', ')} and ${xs[xs.length - 1]}`);
const plural = (count: number, word: string) => `${count.toLocaleString('en-US')} ${word}${count === 1 ? '' : 's'}`;

const trace: TraceFn<{ s: string }> = function* ({ s }, v) {
  const n = s.length;
  const total = 2 ** (n - 1);
  const chars = v.array('s', s.split(''), { style: 'chars' });
  const bits = v.array('mask  (1 = cut after this letter)', Array.from({ length: n - 1 }, () => 0));
  const vars = v.vars();
  const partsView = v.array('parts', []);
  const found = v.map('result');

  let frames = 0;
  const emit = (line: number, note: string) => {
    if (frames >= LIMIT) return null;
    frames++;
    return v.frame(line, note);
  };

  let tried = 0;
  let rejected = 0;
  let pieces = 0;
  let wasted = 0;
  const result: string[][] = [];
  vars.set('mask', 0).set('splits tried', 0).set('splits rejected', 0).set('pieces built', 0);
  const intro = emit(
    5,
    `Each of the ${n - 1} gaps between letters is either a cut or not, so there are 2^${n - 1} = ${plural(total, 'split')}. Build every one of them, then check whether all of its pieces are palindromes.`,
  );
  if (intro) yield intro;

  for (let mask = 0; mask < total; mask++) {
    tried++;
    const cuts: number[] = [];
    const parts: string[] = [];
    const ranges: [number, number][] = [];
    let start = 0;
    for (let end = 0; end < n; end++) {
      if (end === n - 1 || ((mask >> end) & 1) === 1) {
        parts.push(s.slice(start, end + 1));
        ranges.push([start, end]);
        if (end < n - 1) cuts.push(end);
        start = end + 1;
      }
    }
    pieces += parts.length;

    for (let g = 0; g < n - 1; g++) bits.set(g, (mask >> g) & 1);
    bits.keep(Array.from({ length: n - 1 }, (_, g) => g), null);
    if (cuts.length) bits.mark(cuts, 'active');
    for (let j = 0; j < n; j++) chars.keep(j, null);
    chars.range(null);
    partsView.setAll(parts);
    vars.set('mask', mask).set('splits tried', tried).set('pieces built', pieces);
    const where = cuts.length ? `cuts after ${cuts.length === 1 ? 'index' : 'indexes'} ${listing(cuts)}` : 'no cuts';
    const built = emit(
      14,
      mask === 0
        ? `mask = 0 has ${where}: the whole string is one piece, ${fmt(parts)}. Now check it.`
        : mask === 1
          ? `mask = 1 sets bit 0, so cut after index 0: ${fmt(parts)}. Every split is built in full before any piece is checked.`
          : `mask = ${mask}: ${where} → ${fmt(parts)}.`,
    );
    if (built) yield built;

    let bad = -1;
    let pair: [number, number] | null = null;
    for (let k = 0; k < parts.length; k++) {
      pair = mismatch(parts[k]);
      if (pair) {
        bad = k;
        break;
      }
    }

    if (bad >= 0 && pair) {
      rejected++;
      wasted += parts.length;
      vars.set('splits rejected', rejected).mark('splits rejected', 'bad');
      const [lo, hi] = ranges[bad];
      chars.range(lo, hi).mark([lo + pair[0], lo + pair[1]], 'bad');
      partsView.mark(bad, 'bad');
      for (let k = 0; k < bad; k++) partsView.mark(k, 'found');
      const piece = parts[bad];
      const earlier = bad ? `${bad === 1 ? 'The first piece passes, but ' : `The first ${bad} pieces pass, but `}` : '';
      const note = rejected === 1
        ? `${earlier}"${piece}" is not a palindrome: '${piece[pair[0]]}' ≠ '${piece[pair[1]]}'. Return false: the split is rejected${parts.length === 1 ? '' : `, and ${parts.length === 2 ? 'both' : `all ${parts.length}`} pieces were cut for nothing`}.`
        : `${earlier}"${piece}" fails ('${piece[pair[0]]}' ≠ '${piece[pair[1]]}'): rejected.`;
      const f = emit(25, note);
      if (f) yield f;
      continue;
    }

    result.push(parts);
    const k = result.length - 1;
    found.set(k, parts).mark(k, 'found');
    partsView.mark(Array.from({ length: parts.length }, (_, j) => j), 'found');
    const f = emit(15, `Every piece of ${fmt(parts)} reads the same both ways, so the split is kept.`);
    if (f) yield f;
  }

  bits.keep(Array.from({ length: n - 1 }, (_, g) => g), null);
  chars.range(null);
  partsView.setAll([]);
  vars.mark('splits tried', 'done');
  const skipped = frames >= LIMIT ? 'The animation skipped the later splits, which repeat the same pattern. ' : '';
  yield v.frame(
    18,
    rejected
      ? `${skipped}Tried all ${plural(tried, 'split')} and kept ${result.length}. The other ${plural(rejected, 'split')} were built in full first, ${plural(wasted, 'piece')} cut for nothing. Backtracking never extends a piece that isn't a palindrome, so it never builds those splits.`
      : `${skipped}All ${plural(tried, 'split')} are valid here, so nothing was wasted. On most strings almost every split fails.`,
  );
  return result;
};

export default trace;
