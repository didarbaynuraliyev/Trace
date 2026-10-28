import type { TraceFn } from '@viz';

const trace: TraceFn<{ temperatures: number[] }> = function* ({ temperatures: t }, v) {
  const n = t.length;
  const bars = v.array('temperatures', t, { style: 'bars' });
  const out = v.array('answer', new Array<number | null>(n).fill(null));
  const stack = v.stack('stack  (days still waiting, coldest on top)');
  const answer = new Array<number>(n).fill(0);
  const waiting: number[] = [];
  let labelled = false;
  const label = (d: number) => `day ${d} · ${t[d]}°`;

  yield v.frame(5, 'Walk through the days once. Each day waits on the stack until a warmer day arrives and settles it.');

  for (let day = 0; day < n; day++) {
    bars.pointer('day', day);
    let pops = 0;

    while (waiting.length > 0 && t[waiting[waiting.length - 1]] < t[day]) {
      const top = waiting[waiting.length - 1];
      bars.mark(day, 'active').mark(top, 'compare');
      stack.mark(waiting.length - 1, 'compare');
      yield v.frame(6, `${t[top]}° on day ${top} < ${t[day]}°, so day ${day} is the first warmer day after day ${top}.`);

      waiting.pop();
      stack.pop();
      answer[top] = day - top;
      pops++;
      out.set(top, answer[top]).mark(top, 'found');
      bars.keep(top, 'done').mark(day, 'active');
      const insight: boolean = !labelled && pops >= 2;
      labelled ||= insight;
      yield v.frame(
        8,
        pops >= 2
          ? `answer[${top}] = ${day} − ${top} = ${answer[top]}. Day ${day} settles another waiting day: one warm day can answer several at once.`
          : `answer[${top}] = ${day} − ${top} = ${answer[top]}. Day ${top} is settled and leaves the stack.`,
        insight ? 'insight' : undefined,
      );
    }

    if (waiting.length > 0) {
      const top = waiting[waiting.length - 1];
      bars.mark(day, 'active').mark(top, 'compare');
      stack.mark(waiting.length - 1, 'compare');
      yield v.frame(
        6,
        waiting.length === 1
          ? `${t[top]}° on day ${top} is not colder than ${t[day]}°, so day ${top} keeps waiting.`
          : `${t[top]}° on day ${top} is not colder than ${t[day]}°, so stop. Every day below it on the stack is at least as warm, so none of them can be settled either.`,
      );
    }

    waiting.push(day);
    stack.push(label(day)).mark(waiting.length - 1, 'active');
    bars.mark(day, 'active');
    yield v.frame(
      10,
      waiting.length === 1
        ? `Push day ${day}. No one else is waiting, so it starts the stack.`
        : `Push day ${day}. It is no warmer than the day below it, so temperatures still never rise toward the top.`,
    );
  }

  bars.pointer('day', null);
  for (const d of waiting) out.set(d, 0).keep(d, 'muted');
  waiting.forEach((_, k) => stack.mark(k, 'muted'));
  const left = waiting.map((d) => `day ${d}`).join(', ');
  yield v.frame(
    12,
    `No warmer day came for ${left}, so ${waiting.length === 1 ? 'its answer stays' : 'their answers stay'} 0. Every day was pushed once and popped at most once.`,
    'aha',
  );
  return answer;
};

export default trace;
