import type { TraceFn } from '@viz';

const trace: TraceFn<{ temperatures: number[] }> = function* ({ temperatures: t }, v) {
  const n = t.length;
  const bars = v.array('temperatures', t, { style: 'bars' });
  const out = v.array('answer', new Array<number | null>(n).fill(null));
  const vars = v.vars();
  const table = v.map('next  (temperature → nearest later day, empty = never)');
  const answer = new Array<number>(n).fill(0);
  const next = new Map<number, number>();
  let slots = 0;
  const show = () => {
    table.clear();
    for (const temp of [...next.keys()].sort((a, b) => a - b)) table.set(temp, next.get(temp) as number);
  };

  vars.set('slot checks', slots);
  yield v.frame(
    6,
    'Walk from the last day back to the first. next[t] holds the nearest later day with temperature exactly t. Temperatures only go up to 100, so the table has a slot for each.',
  );

  for (let day = n - 1; day >= 0; day--) {
    bars.pointer('day', day).mark(day, 'active');
    if (day + 1 < n) bars.range(day + 1, n - 1);
    vars.set('day', day);

    const from = t[day] + 1;
    const checked = Math.max(0, 101 - from);
    slots += checked;
    let warmer = Infinity;
    const candidates: number[] = [];
    for (const [temp, later] of next) {
      if (temp >= from) {
        candidates.push(temp);
        warmer = Math.min(warmer, later);
      }
    }
    show();
    for (const temp of next.keys()) table.mark(temp, temp >= from ? 'compare' : 'muted');
    const hasWarmer = warmer !== Infinity;
    if (hasWarmer) {
      table.mark(t[warmer], 'found');
      bars.mark(warmer, 'found');
    }
    vars.set('warmer', hasWarmer ? warmer : '∞').set('slot checks', slots).mark('slot checks', 'active');
    let note: string;
    if (checked === 0) note = `Nothing is warmer than 100°, so there are no slots to check.`;
    else if (!hasWarmer) note = `Check all ${checked} slots from ${from}° to 100°. None of them holds a later day, so nothing warmer comes after day ${day}.`;
    else {
      const list = candidates.sort((a, b) => a - b).map((temp) => `${temp}° on day ${next.get(temp)}`).join(', ');
      note = `Check all ${checked} slots from ${from}° to 100°, even the empty ones. Filled: ${list}. The nearest is day ${warmer}.`;
    }
    yield v.frame(10, note);

    if (hasWarmer) {
      answer[day] = warmer - day;
      out.set(day, answer[day]).keep(day, 'found');
      bars.mark(day, 'active').mark(warmer, 'found');
      yield v.frame(13, `answer[${day}] = ${warmer} − ${day} = ${answer[day]}.`);
    } else {
      out.set(day, 0).keep(day, 'muted');
      bars.mark(day, 'active');
      yield v.frame(12, `warmer is still ∞, so answer[${day}] stays 0.`);
    }

    const old = next.get(t[day]);
    next.set(t[day], day);
    show();
    table.mark(t[day], 'active');
    bars.keep(day, 'done').mark(day, 'active');
    yield v.frame(
      15,
      old === undefined
        ? `Record next[${t[day]}] = ${day}: every earlier day that is colder than ${t[day]}° can now see day ${day}.`
        : `Overwrite next[${t[day]}] with ${day}. Day ${old} is still ${t[day]}°, but day ${day} comes sooner for every earlier day.`,
    );
  }

  bars.pointer('day', null).range(null);
  vars.mark('slot checks', 'active');
  yield v.frame(
    17,
    `Done after ${slots} slot checks for ${n} days. That is fine for 30…100, but it grows with the range: with temperatures up to 10⁹ neither the table nor the scan would fit.`,
  );
  return answer;
};

export default trace;
