import type { TraceFn } from '@viz';

const digitsOf = (x: number) => String(x).split('').map(Number);
const next = (x: number) => digitsOf(x).reduce((sum, d) => sum + d * d, 0);
const explain = (x: number) => `${digitsOf(x).map((d) => `${d}²`).join(' + ')} = ${next(x)}`;

const trace: TraceFn<{ n: number }> = function* ({ n }, v) {
  const seq: number[] = [n];
  const arr = v.array('the sequence  (each number is the digit-square sum of the one before)', seq);
  const plane = v.graph('where each number leads', { directed: true });
  const vars = v.vars();
  plane.node(n);
  let labelled = false;
  let looped = false;

  const extend = (upTo: number): string | null => {
    let event: string | null = null;
    while (seq.length <= upTo) {
      const from = seq[seq.length - 1];
      const to = next(from);
      const seen = plane.nodes.includes(String(to));
      seq.push(to);
      arr.push(to);
      if (!seen) plane.node(to);
      plane.edge(from, to);
      if (seen && !event) {
        event = to === 1 ? 'one' : 'loop';
        if (to !== 1) {
          looped = true;
          plane.keepEdge(from, to, 'bad');
        }
      }
    }
    return event;
  };

  let slowAt = 0;
  let fastAt = 1;
  const place = () => {
    arr.pointer('slow', slowAt).pointer('fast', fastAt);
    plane.pointer('slow', seq[slowAt]).pointer('fast', seq[fastAt]);
    vars.set('slow', seq[slowAt]).set('fast', seq[fastAt]);
  };

  arr.pointer('slow', 0);
  plane.pointer('slow', n).mark(n, 'active');
  vars.set('slow', n);
  yield v.frame(3, `Every number has exactly one next number, so the sequence is a path. Either it reaches 1 and stays there, or it runs into a loop. slow starts at ${n}.`);

  extend(1);
  place();
  arr.mark(1, 'active');
  yield v.frame(4, `fast starts one step ahead: next(${n}) = ${explain(n)}`);

  for (;;) {
    const slow = seq[slowAt];
    const fast = seq[fastAt];
    if (fast === 1 || slow === fast) break;
    arr.mark(slowAt, 'compare').mark(fastAt, 'compare');
    yield v.frame(5, `fast = ${fast} is not 1 and has not met slow = ${slow}, so keep going: slow moves 1 step, fast moves 2`);

    slowAt++;
    place();
    arr.mark(slowAt, 'active');
    plane.mark(seq[slowAt], 'active');
    yield v.frame(6, `slow: next(${slow}) = ${explain(slow)}`);

    const event = extend(fastAt + 2);
    const mid = seq[fastAt + 1];
    fastAt += 2;
    place();
    arr.mark(fastAt, 'active');
    plane.mark(seq[fastAt], 'active');
    const steps = `fast: next(${fast}) = ${explain(fast)}, then next(${mid}) = ${explain(mid)}`;
    if (event === 'loop' && !labelled) {
      labelled = true;
      const again = seq.findIndex((x, i) => i > 0 && seq.indexOf(x) < i);
      yield v.frame(
        7,
        `${steps}. The sequence has produced ${seq[again]} a second time. Since each number has only one next number, everything after it repeats the same loop forever, and 1 is not in that loop.`,
        'insight',
      );
    } else if (event === 'one') {
      yield v.frame(7, `${steps}. next(1) = 1² = 1, so once the sequence reaches 1 it stays there.`);
    } else {
      yield v.frame(7, steps);
    }
  }

  const slow = seq[slowAt];
  const fast = seq[fastAt];
  if (fast === 1) {
    arr.mark(fastAt, 'found');
    plane.keep(1, 'found');
    yield v.frame(9, `fast reached 1, so ${n} is happy`);
    return true;
  }
  arr.mark(slowAt, 'bad').mark(fastAt, 'bad');
  plane.mark(slow, 'bad');
  yield v.frame(
    9,
    `fast caught up with slow at ${slow}. ${looped ? 'Inside a loop' : 'In a loop'} the faster runner always laps the slower one, and since fast ≠ 1, the loop does not contain 1: ${n} is not happy.`,
  );
  return false;
};

export default trace;
