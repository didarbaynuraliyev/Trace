import type { Frame, TraceFn, Viz } from '@viz';

interface Input {
  tickets: string[][];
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

const ticketsWord = (count: number) => `${count} ticket${count === 1 ? '' : 's'}`;

function* run({ tickets }: Input, v: Viz): Generator<Frame, string[], void> {
  const graph = v.graph('tickets  (×n = copies of that ticket still unused)', { directed: true });
  const left = v.map('unused tickets  (airport → destinations, smallest first)');
  const stack = v.stack('stack  (the trip being explored)');
  const total = tickets.length + 1;
  const route = v.array('itinerary  (written from the back)', new Array<string | null>(total).fill(null));
  const flights = new Map<string, string[]>();
  const copies = new Map<string, number>();
  const label = (from: string, to: string) => {
    const c = copies.get(`${from}->${to}`) ?? 0;
    return c > 1 ? `×${c}` : undefined;
  };

  graph.node('JFK');
  flights.set('JFK', []);
  for (const [from, to] of tickets) {
    for (const airport of [from, to]) {
      if (!flights.has(airport)) {
        flights.set(airport, []);
        graph.node(airport);
      }
    }
    flights.get(from)!.push(to);
    copies.set(`${from}->${to}`, (copies.get(`${from}->${to}`) ?? 0) + 1);
  }
  for (const [airport, list] of flights) {
    list.sort();
    left.set(airport, [...list]);
  }
  for (const key of copies.keys()) {
    const [from, to] = key.split('->');
    graph.edge(from, to, label(from, to));
  }
  yield v.frame(
    5,
    `Group the ${ticketsWord(tickets.length)} by departure airport and keep each list sorted, so the alphabetically smallest unused destination is always first.`,
  );

  stack.push('JFK');
  graph.pointer('at', 'JFK').mark('JFK', 'active');
  yield v.frame(9, `The trip starts at JFK`);

  let unused = tickets.length;
  let written = 0;
  let labelled = false;
  while (stack.length > 0) {
    const top = stack.peek() as string;
    const next = flights.get(top)!;
    if (next.length > 0) {
      const to = next.shift()!;
      unused--;
      const key = `${top}->${to}`;
      copies.set(key, copies.get(key)! - 1);
      graph.edge(top, to, label(top, to)).markEdge(top, to, 'active').pointer('at', to).mark(to, 'active');
      if (copies.get(key) === 0) graph.keepEdge(top, to, 'done');
      left.set(top, [...next]).mark(top, 'active');
      stack.push(to);
      stack.mark(stack.length - 1, 'active');
      yield v.frame(
        13,
        `${to} is the smallest unused destination from ${top}, so fly ${top} → ${to}. ${unused === 0 ? 'That was the last ticket.' : `${ticketsWord(unused)} left.`}`,
      );
      continue;
    }
    stack.pop();
    written++;
    const at = total - written;
    route.set(at, top).keep(at, 'found').mark(at, 'active');
    const below = stack.length > 0 ? (stack.peek() as string) : null;
    graph.pointer('at', below).mark(top, unused > 0 ? 'bad' : 'found');
    if (below) graph.mark(below, 'active');
    const insight: boolean = !labelled && unused > 0;
    labelled ||= insight;
    let note: string;
    if (written === 1 && unused > 0) {
      note = `Nothing leaves ${top}, yet ${ticketsWord(unused)} are still unused. Those must be flown before the final arrival here, so ${top} is the very last stop: write it at the back and back up to ${below}.`;
    } else if (written === 1) {
      note = `Nothing leaves ${top} and every ticket is used, so ${top} is the last stop: write it at the back and back up to ${below}.`;
    } else if (below && written === 2) {
      note = `${top} has no unused tickets left. Everything still on the stack comes before it, so write ${top} just in front of the part already written and back up to ${below}.`;
    } else if (below) {
      note = `${top} has no unused tickets left: write it in front and back up to ${below}`;
    } else {
      note = `${top} is the bottom of the stack: it is the first airport of the trip`;
    }
    yield v.frame(15, note, insight ? 'insight' : undefined);
  }

  const result = route.values.map((x) => String(x));
  yield v.frame(18, `Every ticket is used once. The trip is ${result.join(' → ')}.`);
  return result;
}

const trace: TraceFn<Input> = (input, v) => capped(run(input, v));

export default trace;
