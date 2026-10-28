import type { TraceFn } from '@viz';

const trace: TraceFn<{ heights: number[] }> = function* ({ heights: h }, v) {
  const n = h.length;
  const bars = v.array('heights', h, { style: 'bars' });
  const vars = v.vars();
  const stack = v.stack('stack  (bars waiting for a right wall, heights rise upward)');
  const waiting: number[] = [];
  let best = 0;
  let bestSpan: [number, number] | null = null;
  let labelled = false;
  const span = (lo: number, hi: number) => (lo === hi ? `bar ${lo}` : `bars ${lo}–${hi}`);

  vars.set('best', 0);
  yield v.frame(5, 'Every rectangle is as tall as its lowest bar. For each bar, find the nearest lower bar on both sides: those are the walls of its widest rectangle.');

  for (let i = 0; i <= n; i++) {
    const current = i === n ? 0 : h[i];
    let popped = 0;
    bars.pointer('i', i).range(null);
    vars.set('current', current);
    if (i < n) bars.mark(i, 'active');
    if (i === n) {
      yield v.frame(7, `i = ${n} is past the end. Treat it as a bar of height 0: it is lower than everything, so every bar still waiting gets measured.`);
    }

    while (waiting.length > 0 && h[waiting[waiting.length - 1]] >= current) {
      const top = waiting[waiting.length - 1];
      bars.mark(top, 'compare');
      if (i < n) bars.mark(i, 'active');
      stack.mark(waiting.length - 1, 'compare');
      yield v.frame(
        8,
        i < n
          ? `${h[top]} ≥ ${current}: bar ${top} can't stretch past bar ${i}, so i = ${i} is its right wall. Pop it and measure.`
          : `${h[top]} ≥ 0: the imaginary bar is the right wall for bar ${top}. Pop it and measure.`,
      );

      waiting.pop();
      stack.pop();
      popped++;
      const height = h[top];
      const left = waiting.length > 0 ? waiting[waiting.length - 1] : -1;
      const width = i - left - 1;
      const area = height * width;
      bars.range(left + 1, i - 1).mark(top, 'active');
      if (left >= 0) {
        bars.mark(left, 'compare');
        stack.mark(waiting.length - 1, 'compare');
      }
      if (i < n) bars.mark(i, 'compare');
      vars.set('height', height).set('left', left).mark('left', 'active');
      yield v.frame(
        10,
        left >= 0
          ? `Under it on the stack is bar ${left} (height ${h[left]}), lower than ${height}: the left wall. Every bar between the two walls is at least ${height} tall.`
          : `The stack is empty: no bar to its left is lower than ${height}, so the rectangle reaches all the way to bar 0 (left = −1).`,
      );

      const improved = area > best;
      best = Math.max(best, area);
      if (improved) bestSpan = [left + 1, i - 1];
      bars.keep(top, 'done').range(left + 1, i - 1);
      const inside = Array.from({ length: width }, (_, k) => left + 1 + k);
      bars.mark(inside, improved ? 'found' : 'active');
      vars.set('width', width).set('area', area).set('best', best).mark('area', 'active');
      if (improved) vars.mark('best', 'found');
      const insight: boolean = !labelled && width > 1;
      labelled ||= insight;
      const one = top + 1 === i - 1;
      const extra = insight && i - 1 > top
        ? ` ${one ? `Bar ${top + 1} was` : `Bars ${top + 1}–${i - 1} were`} popped earlier for being taller, so the rectangle stretches over ${one ? 'it' : 'them'} to reach the wall at ${i}.`
        : '';
      yield v.frame(
        11,
        `Height ${height} over ${span(left + 1, i - 1)}: ${height} × (${i} − ${left < 0 ? '(−1)' : left} − 1) = ${height} × ${width} = ${area}. ${improved ? 'A new best.' : `Not better than ${best}.`}${extra}`,
        insight ? 'insight' : undefined,
      );
      bars.range(null);
    }

    if (i === n) break;

    if (waiting.length > 0) {
      const top = waiting[waiting.length - 1];
      bars.mark(top, 'compare').mark(i, 'active');
      stack.mark(waiting.length - 1, 'compare');
      yield v.frame(8, `${h[top]} < ${current}: bar ${top} is lower, so bar ${i} is not its wall. ${popped > 0 ? 'Stop popping.' : 'Nothing to pop.'}`);
    }

    waiting.push(i);
    stack.push(`bar ${i} · h ${h[i]}`).mark(waiting.length - 1, 'active');
    bars.mark(i, 'active');
    yield v.frame(
      13,
      waiting.length === 1
        ? `Push bar ${i}. Its right wall hasn't appeared yet.`
        : `Push bar ${i}. Heights on the stack still rise upward, and each bar's left wall is the one right below it.`,
    );
  }

  bars.pointer('i', null);
  if (bestSpan) {
    bars.range(bestSpan[0], bestSpan[1]);
    bars.mark(Array.from({ length: bestSpan[1] - bestSpan[0] + 1 }, (_, k) => bestSpan![0] + k), 'found');
  }
  vars.mark('best', 'found');
  yield v.frame(15, `Every bar was popped once and measured between its two walls. The largest rectangle has area ${best}.`, 'aha');
  return best;
};

export default trace;
