import type { ArrayHandle, Frame, GraphHandle, MapHandle, TraceFn, VarsHandle, Viz } from '@viz';

interface Input {
  tickets: string[][];
}

const FRAME_BUDGET = 1500;
const WORK_LIMIT = 200_000;

interface Ctx {
  v: Viz;
  graph: GraphHandle;
  lists: MapHandle;
  route: ArrayHandle;
  vars: VarsHandle;
  flights: Map<string, string[]>;
  copies: Map<string, number>;
  path: string[];
  calls: number;
  undone: number;
  aborted: boolean;
  explainedUndo: boolean;
  budget: number;
}

const tickets = (count: number) => `${count} ticket${count === 1 ? '' : 's'}`;
const showing = (ctx: Ctx) => ctx.budget > 0;
const live = (ctx: Ctx) => ctx.budget-- > 0;

function label(ctx: Ctx, from: string, to: string): string | undefined {
  const c = ctx.copies.get(`${from}->${to}`) ?? 0;
  return c > 1 ? `×${c}` : undefined;
}

function drawTicket(ctx: Ctx, from: string, to: string) {
  const used = ctx.copies.get(`${from}->${to}`) === 0;
  ctx.graph.edge(from, to, label(ctx, from, to)).keepEdge(from, to, used ? 'done' : null);
  ctx.lists.set(from, [...(ctx.flights.get(from) ?? [])]);
}

function* fly(ctx: Ctx, airport: string, left: number): Generator<Frame, boolean, void> {
  const { v, graph, lists, route, vars, flights, path } = ctx;
  if (ctx.calls >= WORK_LIMIT) {
    ctx.aborted = true;
    return false;
  }
  ctx.calls++;
  if (left === 0) {
    if (live(ctx)) {
      vars.set('calls', ctx.calls);
      graph.pointer('at', airport).mark(airport, 'found');
      route.keep(route.length - 1, 'found');
      yield v.frame(18, 'No tickets left: the route uses every ticket exactly once. true travels back up through every open call, and nothing more is undone.');
    }
    return true;
  }

  const next = flights.get(airport) ?? [];
  for (let i = 0; i < next.length; i++) {
    const to = next.splice(i, 1)[0];
    path.push(to);
    const key = `${airport}->${to}`;
    ctx.copies.set(key, (ctx.copies.get(key) ?? 0) - 1);
    if (showing(ctx)) {
      route.push(to);
      drawTicket(ctx, airport, to);
      vars.set('tickets left', left - 1).set('calls', ctx.calls);
    }
    if (live(ctx)) {
      graph.pointer('at', to).mark(to, 'active').markEdge(airport, to, 'active');
      lists.mark(airport, 'active');
      route.mark(route.length - 1, 'active');
      const which = i === 0
        ? `${to} is the smallest unused destination from ${airport}`
        : `${to} is next in ${airport}'s list after ${next[i - 1]}, which failed`;
      yield v.frame(
        24,
        `${which}, so fly ${airport} → ${to}. ${left - 1 === 0 ? 'That was the last ticket.' : `${tickets(left - 1)} left.`}`,
      );
    }

    const ok = yield* fly(ctx, to, left - 1);
    if (ctx.aborted) return false;
    if (ok) return true;

    path.pop();
    next.splice(i, 0, to);
    ctx.copies.set(key, (ctx.copies.get(key) ?? 0) + 1);
    ctx.undone++;
    if (showing(ctx)) {
      route.pop();
      drawTicket(ctx, airport, to);
      vars.set('tickets left', left).set('calls', ctx.calls).set('flights undone', ctx.undone);
    }
    if (live(ctx)) {
      graph.pointer('at', airport).mark(airport, 'active').markEdge(airport, to, 'bad');
      lists.mark(airport, 'active');
      vars.mark('flights undone', 'bad');
      const first = !ctx.explainedUndo;
      ctx.explainedUndo = true;
      yield v.frame(
        28,
        first
          ? `Undo ${airport} → ${to}: take ${to} off the route and put the ticket back at position ${i} of ${airport}'s list. Every wrong guess is paid for twice, once to fly it and once to undo it, and the whole search below it was wasted.`
          : `Undo ${airport} → ${to}: ${to} leaves the route and its ticket goes back into ${airport}'s list.`,
      );
    }
  }

  if (live(ctx)) {
    graph.pointer('at', airport).mark(airport, 'bad');
    vars.mark('tickets left', 'bad');
    const why = !flights.has(airport)
      ? `Nothing ever leaves ${airport}`
      : next.length === 0
        ? `Every ticket out of ${airport} is already on the route`
        : next.length === 1
          ? `The only unused ticket out of ${airport} led to a dead end`
          : `All ${next.length} unused tickets out of ${airport} led to dead ends`;
    yield v.frame(30, `${why}, yet ${tickets(left)} ${left === 1 ? 'is' : 'are'} still unused. This trip is stuck here: return false.`);
  }
  return false;
}

function hierholzer(input: string[][]): string[] {
  const flights = new Map<string, string[]>();
  for (const [from, to] of input) {
    if (!flights.has(from)) flights.set(from, []);
    flights.get(from)!.push(to);
  }
  for (const list of flights.values()) list.sort();
  const route: string[] = [];
  const stack = ['JFK'];
  while (stack.length > 0) {
    const next = flights.get(stack[stack.length - 1]);
    if (next && next.length > 0) stack.push(next.shift()!);
    else route.unshift(stack.pop()!);
  }
  return route;
}

const trace: TraceFn<Input> = function* ({ tickets: input }, v) {
  const graph = v.graph('tickets  (×n = copies of that ticket still unused)', { directed: true });
  const lists = v.map('unused tickets  (airport → destinations, sorted)');
  const route = v.array('route  (the trip so far)', ['JFK']);
  const vars = v.vars();
  const flights = new Map<string, string[]>();
  const copies = new Map<string, number>();
  const ctx: Ctx = {
    v, graph, lists, route, vars, flights, copies, path: ['JFK'], calls: 0, undone: 0, aborted: false, explainedUndo: false, budget: FRAME_BUDGET,
  };

  graph.node('JFK');
  for (const [from, to] of input) {
    for (const airport of [from, to]) if (!graph.nodes.includes(airport)) graph.node(airport);
    if (!flights.has(from)) flights.set(from, []);
    flights.get(from)!.push(to);
    copies.set(`${from}->${to}`, (copies.get(`${from}->${to}`) ?? 0) + 1);
  }
  for (const [airport, list] of flights) {
    list.sort();
    lists.set(airport, [...list]);
  }
  for (const key of copies.keys()) {
    const [from, to] = key.split('->');
    graph.edge(from, to, label(ctx, from, to));
  }
  vars.set('tickets left', input.length).set('calls', 0).set('flights undone', 0);
  yield v.frame(
    8,
    `Group the ${tickets(input.length)} by departure airport and sort each list. The search tries the smallest destination first, so the first complete trip it finds is the smallest one.`,
  );

  graph.pointer('at', 'JFK').mark('JFK', 'active');
  route.mark(0, 'active');
  yield v.frame(
    12,
    'Start at JFK. fly tries the unused tickets out of the current airport in order. If a choice gets stuck before every ticket is used, it undoes that flight and tries the next one.',
  );

  yield* fly(ctx, 'JFK', input.length);

  const answer = ctx.aborted ? hierholzer(input) : [...ctx.path];
  for (const key of copies.keys()) {
    const [from, to] = key.split('->');
    if (ctx.aborted) {
      graph.edge(from, to).keepEdge(from, to, 'done');
      lists.set(from, []);
    } else {
      drawTicket(ctx, from, to);
    }
  }
  route.setAll(answer);
  for (let k = 0; k < answer.length; k++) route.keep(k, 'found');
  graph.pointer('at', null);
  vars
    .set('tickets left', 0)
    .set('calls', ctx.calls)
    .set('flights undone', ctx.undone)
    .mark('calls', 'active')
    .mark('flights undone', ctx.undone > 0 ? 'bad' : 'done');
  if (ctx.aborted) {
    yield v.frame(
      13,
      `The animation stopped after ${ctx.calls.toLocaleString('en-US')} calls and ${ctx.undone.toLocaleString('en-US')} undone flights. On inputs like this the search keeps undoing and retrying, and the number of calls grows exponentially. The route shown is the trip it would eventually return.`,
    );
    return answer;
  }

  const skipped = ctx.budget < 0 ? 'The animation skipped the later steps, which repeat the same pattern. ' : '';
  const cost = ctx.undone === 0
    ? `No guess failed this time: ${ctx.calls} calls for ${tickets(input.length)}.`
    : `It took ${ctx.calls.toLocaleString('en-US')} calls and undid ${ctx.undone.toLocaleString('en-US')} flight${ctx.undone === 1 ? '' : 's'}.`;
  yield v.frame(
    13,
    `${skipped}The trip is ${answer.join(' → ')}. ${cost} On bad inputs the dead ends hide deep in the search: 100 airports in a row, each with a side trip whose name sorts after the next airport (300 tickets), take 2¹⁰² − 3 ≈ 5·10³⁰ calls.`,
  );
  return answer;
};

export default trace;
