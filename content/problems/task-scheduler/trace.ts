import type { Frame, GridHandle, TraceFn, Viz } from '@viz';

const plural = (c: number, word: string) => `${c} ${word}${c === 1 ? '' : 's'}`;
const times = (c: number) => plural(c, 'time');

const trace: TraceFn<{ tasks: string[]; n: number }> = function* ({ tasks, n }, v) {
  const arr = v.array('tasks', tasks, { style: 'chars' });
  const vars = v.vars();
  const count = v.map('count  (task → times it must run)');
  const counts = new Map<string, number>();
  vars.set('n', n);
  yield v.frame(3, 'Tasks may run in any order, so the list order is irrelevant. Only how often each letter must run matters.');

  for (let i = 0; i < tasks.length; i++) {
    const t = tasks[i];
    const c = (counts.get(t) ?? 0) + 1;
    counts.set(t, c);
    arr.pointer('task', i).mark(i, 'active');
    count.set(t, c).mark(t, 'active');
    yield v.frame(5, c === 1 ? `First ${t}` : `${t} again: it must run ${times(c)}`);
    arr.keep(i, 'done');
  }
  arr.pointer('task', null);

  const letters = [...counts.keys()].sort();
  let maxCount = 0;
  vars.set('maxCount', maxCount);
  for (let j = 0; j < letters.length; j++) {
    const t = letters[j];
    const c = counts.get(t)!;
    const bigger = c > maxCount;
    maxCount = Math.max(maxCount, c);
    count.mark(t, 'active');
    vars.set('maxCount', maxCount).mark('maxCount', bigger ? 'active' : 'compare');
    const lead = j === 0 ? 'Letters that never appear have count 0 and change nothing. ' : '';
    yield v.frame(9, bigger ? `${lead}${t} runs ${times(c)}, the most so far` : `${lead}${t} runs ${times(c)}, not more than ${maxCount}`);
  }

  let tied = 0;
  vars.set('tiedForMax', tied);
  for (const t of letters) {
    const c = counts.get(t)!;
    if (c === maxCount) {
      tied++;
      count.keep(t, 'found');
      vars.set('tiedForMax', tied).mark('tiedForMax', 'active');
      yield v.frame(14, `${t} runs ${times(maxCount)}, the maximum: tiedForMax = ${tied}`);
    } else {
      count.mark(t, 'muted');
      yield v.frame(13, `${t} runs only ${times(c)}, fewer than ${maxCount}`);
    }
  }

  const top = letters.filter((t) => counts.get(t) === maxCount);
  const rest = letters
    .filter((t) => counts.get(t)! < maxCount)
    .sort((a, b) => counts.get(b)! - counts.get(a)! || (a < b ? -1 : 1));
  const restTotal = rest.reduce((sum, t) => sum + counts.get(t)!, 0);
  let width = Math.max(n + 1, tied);
  if (maxCount > 1 && restTotal > (maxCount - 1) * (width - tied)) width = tied + Math.ceil(restTotal / (maxCount - 1));

  const cells: string[][] = [];
  for (let r = 0; r < maxCount; r++) {
    const row: string[] = [];
    for (let c = 0; c < width; c++) row.push(c < tied ? top[c] : r < maxCount - 1 && c <= n ? 'idle' : '');
    cells.push(row);
  }
  const grid = v.grid('schedule  (read row by row)', cells, { rowLabels: cells.map((_, r) => `round ${r + 1}`) });
  cells.forEach((row, r) => row.forEach((cell, c) => grid.keep(r, c, cell === '' ? 'muted' : c < tied ? 'found' : null)));

  const spare = width > Math.max(n + 1, tied) ? ' Grey cells are spare room, used only if the other tasks overflow the idle slots.' : '';
  const who = top.length === 1 ? `${top[0]} runs` : `${top.join(', ')} each run`;
  yield v.frame(
    17,
    maxCount === 1
      ? 'Every letter runs once, so no cooldown ever applies: a single round holds all tasks.'
      : tied > n + 1
        ? `${who} ${times(maxCount)}. ${tied} letters per round already exceed n + 1 = ${plural(n + 1, 'slot')}, so every cooldown is covered.${spare}`
        : `${who} ${times(maxCount)} with at least ${plural(n, 'unit')} between runs. That forces ${plural(maxCount - 1, 'full round')} of n + 1 = ${plural(n + 1, 'slot')}, plus a last round holding only the most frequent letters.${spare}`,
    'insight',
  );

  yield* fill(grid, rest, counts, maxCount - 1, tied, n, v);

  const frameLength = (maxCount - 1) * (n + 1) + tied;
  vars.set('frameLength', frameLength).mark('frameLength', 'active');
  yield v.frame(17, `frameLength = (maxCount - 1) · (n + 1) + tiedForMax = ${maxCount - 1} · ${n + 1} + ${tied} = ${frameLength}`);

  const result = Math.max(frameLength, tasks.length);
  const schedule = cells.map((row, r) => row.map((_, c) => String(grid.get(r, c))));
  const idle = schedule.flat().filter((cell) => cell === 'idle').length;
  vars.set('answer', result).mark('answer', 'found');
  vars.set('one order', schedule.map((row) => row.filter((cell) => cell !== '').join(' ')).join(' | '));
  yield v.frame(
    18,
    frameLength > tasks.length
      ? `The frame has ${frameLength} slots for ${tasks.length} tasks, so ${idle} idle slot${idle === 1 ? ' is' : 's are'} unavoidable. Answer: ${result}.`
      : frameLength === tasks.length
        ? `The tasks fill the frame exactly, with no idle slot. Answer: ${result}.`
        : `The tasks overflow the frame (${tasks.length} > ${frameLength}), so the processor never needs to idle. Answer: tasks.length = ${result}.`,
  );
  return result;
};

function* fill(
  grid: GridHandle,
  rest: string[],
  counts: Map<string, number>,
  rows: number,
  tied: number,
  n: number,
  v: Viz,
): Generator<Frame, void, void> {
  let pos = 0;
  for (const t of rest) {
    const c = counts.get(t)!;
    const placed: [number, number][] = [];
    for (let j = 0; j < c; j++) {
      const r = pos % rows;
      const col = tied + Math.floor(pos / rows);
      grid.set(r, col, t).keep(r, col, null).mark(r, col, 'active');
      placed.push([r, col]);
      pos++;
    }
    const overflow = placed.some(([, col]) => col > n);
    yield v.frame(
      17,
      overflow
        ? `${t} (${times(c)}) no longer fits into idle slots, so the rounds get longer. A longer round only widens the gaps, so no cooldown breaks.`
        : c === 1
          ? `${t} runs once, so it can take the next free slot`
          : `${t} (${times(c)}) fills free slots column by column, one per round, so its runs are a full round apart`,
    );
  }
}

export default trace;
