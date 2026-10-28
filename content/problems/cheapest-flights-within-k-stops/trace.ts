import type { Frame, TraceFn, Viz } from '@viz';

interface Input {
  n: number;
  flights: number[][];
  src: number;
  dst: number;
  k: number;
}

const LIMIT = 1500;

function* capped<R>(steps: Generator<Frame, R, void>): Generator<Frame, R, void> {
  let shown = 0;
  let last: Frame | null = null;
  for (;;) {
    const step = steps.next();
    if (step.done) {
      if (last) yield last;
      return step.value;
    }
    if (shown < LIMIT) {
      shown++;
      yield step.value;
    } else {
      last = step.value;
    }
  }
}

const show = (x: number) => (x === Infinity ? '∞' : x);
const flightsWord = (count: number) => `${count} flight${count === 1 ? '' : 's'}`;

function* run({ n, flights, src, dst, k }: Input, v: Viz): Generator<Frame, number, void> {
  const graph = v.graph('flights  (badge = cheapest price in cost)', { directed: true });
  let cost = new Array<number>(n).fill(Infinity);
  cost[src] = 0;
  const costRow = v.array('cost  (cheapest with ≤ round flights, read only)', cost.map(show));
  const nextRow = v.array('next  (this round writes here)', cost.map(show));
  const vars = v.vars();
  let labelled = false;

  for (let i = 0; i < n; i++) graph.node(i).badge(i, show(cost[i]));
  for (const [from, to, price] of flights) graph.edge(from, to, price);
  graph.pointer('src', src).pointer('dst', dst).keep(src, 'done');
  vars.set('k', k).set('rounds', k + 1);
  yield v.frame(
    5,
    `With 0 flights only city ${src} is reachable, for free. Each round allows one more flight, and k = ${k} stop${k === 1 ? '' : 's'} means at most ${flightsWord(k + 1)}, so ${k + 1} round${k === 0 ? '' : 's'}.`,
  );

  for (let round = 0; round <= k; round++) {
    const next = cost.slice();
    nextRow.setAll(next.map(show));
    vars.set('round', round + 1).mark('round', 'active');
    yield v.frame(
      7,
      `Round ${round + 1}: copy cost into next. Prices are read from cost, which holds routes of at most ${flightsWord(round)}, and improvements go into next.`,
    );
    for (const [from, to, price] of flights) {
      costRow.mark(from, 'compare');
      nextRow.mark(to, 'active');
      graph.mark(from, 'compare').mark(to, 'active');
      const fresher = next[from] < cost[from];
      if (cost[from] === Infinity) {
        graph.markEdge(from, to, 'muted');
        const insight: boolean = !labelled && fresher;
        labelled ||= insight;
        let note = `City ${from} can't be reached with ${flightsWord(round)} yet, so the flight ${from} → ${to} is no use this round`;
        if (insight) {
          note = `next[${from}] is already ${next[from]}, but that price was set by a flight in this same round. cost[${from}] is still ∞, so ${from} → ${to} has to wait: chaining it now would use ${flightsWord(round + 2)}.`;
        } else if (fresher) {
          note = `cost[${from}] is still ∞ (next[${from}] = ${next[from]} came from this round), so ${from} → ${to} waits for the next round`;
        }
        yield v.frame(12, note, insight ? 'insight' : undefined);
        continue;
      }
      const offer = cost[from] + price;
      const aside = fresher ? ` (cost[${from}] = ${cost[from]}, not the fresher next[${from}] = ${next[from]}, which already used this round's flight)` : '';
      if (offer < next[to]) {
        const old = next[to];
        next[to] = offer;
        nextRow.set(to, offer).mark(to, 'found');
        graph.markEdge(from, to, 'found');
        yield v.frame(13, `${cost[from]} + ${price} = ${offer}${aside} beats ${show(old)}, so next[${to}] = ${offer}`);
      } else {
        graph.markEdge(from, to, 'bad');
        yield v.frame(12, `${cost[from]} + ${price} = ${offer}${aside} is not cheaper than next[${to}] = ${next[to]}`);
      }
    }
    const improved: number[] = [];
    for (let i = 0; i < n; i++) if (next[i] < cost[i]) improved.push(i);
    cost = next;
    costRow.setAll(cost.map(show)).mark(improved, 'found');
    for (const i of improved) graph.badge(i, cost[i]).mark(i, 'found');
    yield v.frame(
      16,
      improved.length
        ? `End of round ${round + 1}: next becomes cost. City ${improved.join(', ')} got cheaper; every price now uses at most ${flightsWord(round + 1)}.`
        : `End of round ${round + 1}: nothing got cheaper, so cost stays the same`,
    );
  }

  vars.mark('round', 'done');
  if (cost[dst] === Infinity) {
    costRow.mark(dst, 'bad');
    graph.mark(dst, 'bad');
    yield v.frame(18, `City ${dst} is still ∞ after ${k + 1} round${k === 0 ? '' : 's'}: no route with at most ${k} stop${k === 1 ? '' : 's'} exists, so the answer is -1`);
    return -1;
  }
  costRow.mark(dst, 'found');
  graph.mark(dst, 'found');
  yield v.frame(18, `The cheapest way to reach city ${dst} with at most ${k} stop${k === 1 ? '' : 's'} costs ${cost[dst]}`);
  return cost[dst];
}

const trace: TraceFn<Input> = (input, v) => capped(run(input, v));

export default trace;
