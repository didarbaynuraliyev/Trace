import type { TraceFn } from '@viz';

const trace: TraceFn<{ temperatures: number[] }> = function* ({ temperatures: t }, v) {
  const n = t.length;
  const bars = v.array('temperatures', t, { style: 'bars' });
  const out = v.array('answer', new Array<number | null>(n).fill(null));
  const vars = v.vars();
  const answer = new Array<number>(n).fill(0);
  let comparisons = 0;

  vars.set('comparisons', comparisons);
  yield v.frame(4, 'For every day, look forward one day at a time until a strictly warmer day shows up. A day that never finds one keeps 0.');

  for (let day = 0; day < n; day++) {
    for (let k = 0; k < day; k++) bars.keep(k, 'done');
    bars.pointer('day', day).pointer('later', null).range(null);
    vars.set('day', day);
    let found = false;

    for (let later = day + 1; later < n; later++) {
      comparisons++;
      bars.pointer('later', later).range(day + 1, later).mark(day, 'active').mark(later, 'compare');
      vars.set('later', later).set('comparisons', comparisons).mark('comparisons', 'active');
      if (t[later] > t[day]) {
        answer[day] = later - day;
        out.set(day, answer[day]).keep(day, 'found');
        bars.mark(later, 'found');
        yield v.frame(
          8,
          `${t[later]}° on day ${later} is warmer than ${t[day]}°, the first one. answer[${day}] = ${later} − ${day} = ${answer[day]}.`,
        );
        found = true;
        break;
      }
      yield v.frame(7, `${t[later]}° on day ${later} is not warmer than ${t[day]}°, so keep scanning.`);
    }

    if (!found) {
      out.set(day, 0).keep(day, 'muted');
      bars.pointer('later', null).range(null).mark(day, 'active');
      yield v.frame(
        6,
        day === n - 1
          ? `Day ${day} is the last day, so there is nothing to scan and its answer stays 0.`
          : `The scan reached the end: no day after day ${day} is warmer than ${t[day]}°, so its answer stays 0. Every one of those comparisons was for nothing.`,
      );
    }
  }

  bars.pointer('day', null).pointer('later', null).range(null);
  vars.mark('comparisons', 'active');
  yield v.frame(
    13,
    `Done after ${comparisons} comparisons for ${n} days. When the weather keeps cooling, every day scans to the end: about n²/2, or 4.5·10¹⁰ at n = 3·10⁵.`,
  );
  return answer;
};

export default trace;
