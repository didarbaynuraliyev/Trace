import type { TraceFn } from '@viz';

const trace: TraceFn<{ s: string }> = function* ({ s }, v) {
  const n = s.length;
  const chars = v.array('s', s.split(''), { style: 'chars' });
  const vars = v.vars();
  const last = v.map('last  (letter → index of its last copy)');
  const sizes = v.array('sizes', []);
  const lastOf = new Map<string, number>();
  const result: number[] = [];
  let frames = 0;
  const room = () => frames++ < 1500;

  yield v.frame(4, 'First pass: record where each letter appears for the last time. Any piece that holds a letter has to reach at least that far.');
  for (let i = 0; i < n; i++) {
    const c = s[i];
    const seen = lastOf.has(c);
    lastOf.set(c, i);
    if (!room()) continue;
    chars.pointer('i', i).mark(i, 'active');
    last.set(c, i).mark(c, 'active');
    yield v.frame(5, seen ? `Another '${c}' at ${i}, so its last copy is at least at ${i} now.` : `'${c}' at ${i}. A later copy would overwrite this.`);
  }

  let start = 0;
  let end = 0;
  let labelled = false;
  chars.pointer('i', null);
  vars.set('start', start).set('end', end);
  yield v.frame(
    9,
    'Second pass: grow the current piece from start. end is the farthest last copy of any letter seen in the piece, so the piece can only close once i reaches end.',
  );

  for (let i = 0; i < n; i++) {
    const c = s[i];
    const lastC = lastOf.get(c) ?? i;
    const prev = end;
    end = Math.max(end, lastC);
    if (room()) {
      chars.pointer('i', i).pointer('end', end).range(start, end).mark(i, 'active');
      if (lastC !== i) chars.mark(lastC, 'compare');
      last.mark(c, 'active');
      vars.set('i', i).set('end', end).mark('end', end > prev ? 'active' : 'compare');
      let note: string;
      if (i === start) {
        note = lastC === i
          ? `A new piece starts at ${i} with '${c}', and '${c}' never appears again, so end = ${end}.`
          : `A new piece starts at ${i} with '${c}'. Its last copy is at ${lastC}, so the piece must reach at least ${end}.`;
      } else if (end > prev) {
        note = `'${c}' appears again at ${lastC}, beyond the current end ${prev}. The piece must stretch to ${end} to keep every '${c}' inside it.`;
      } else if (lastC === i) {
        note = `This is the last '${c}', and it is inside the piece (end = ${end}). Nothing changes.`;
      } else {
        note = `'${c}' last appears at ${lastC}, already inside the piece (end = ${end}). Nothing changes.`;
      }
      yield v.frame(11, note);
    }

    if (i === end) {
      const size = end - start + 1;
      result.push(size);
      if (room()) {
        for (let k = start; k <= end; k++) chars.keep(k, result.length % 2 === 1 ? 'found' : 'done');
        chars.mark(i, 'active');
        sizes.push(size).mark(result.length - 1, 'found');
        vars.mark('end', 'found');
        const label = !labelled ? 'insight' : undefined;
        const piece = start === end ? `"${s[start]}"` : `"${s.slice(start, end + 1)}"`;
        yield v.frame(
          13,
          !labelled
            ? `i reached end = ${end}: no letter of ${piece} appears again later. Cutting right here is valid, and cutting as early as possible leaves the most room for more pieces. Size ${size}.`
            : `i reached end = ${end}: ${piece} holds every copy of its letters. Cut it off, size ${size}.`,
          label,
        );
        labelled = true;
      }
      start = i + 1;
      vars.set('start', start);
    }
  }

  chars.pointer('i', null).pointer('end', null).range(null);
  yield v.frame(17, `Every cut was made at the earliest valid spot, giving ${result.length} piece${result.length === 1 ? '' : 's'}: [${result.join(', ')}].`, 'aha');
  return result;
};

export default trace;
