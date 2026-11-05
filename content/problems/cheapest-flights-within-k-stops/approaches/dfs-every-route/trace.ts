import type { Frame, TraceFn } from '@viz';

interface Input {
  n: number;
  flights: number[][];
  src: number;
  dst: number;
  k: number;
}

interface Result {
  value: number;
  calls: number;
}

const FRAME_BUDGET = 1500;
const SUPERSCRIPT = '⁰¹²³⁴⁵⁶⁷⁸⁹';
const show = (x: number) => (x === Infinity ? '∞' : String(x));
const big = (x: number) => {
  if (x < 1e6) return String(x);
  const exponent = Math.floor(Math.log10(x));
  const digits = String(exponent)
    .split('')
    .map((d) => SUPERSCRIPT[Number(d)])
    .join('');
  return `${(x / 10 ** exponent).toFixed(1)}·10${digits}`;
};
const name = (city: number, left: number) => `cheapest(${city}, ${left})`;

const trace: TraceFn<Input> = function* ({ n, flights, src, dst, k }, v) {
  const graph = v.graph('flights  (highlighted = the route the calls are on)', { directed: true });
  const stack = v.stack('call stack  (city, flights left)');
  const vars = v.vars();
  const out: [number, number][][] = Array.from({ length: n }, () => []);
  for (const [from, to, price] of flights) out[from].push([to, price]);
  for (let i = 0; i < n; i++) graph.node(i);
  for (const [from, to, price] of flights) graph.edge(from, to, price);
  graph.pointer('src', src).pointer('dst', dst);

  const solved = new Map<string, Result>();
  const route: number[] = [];
  let calls = 0;
  let repeated = 0;
  let budget = FRAME_BUDGET;
  const live = () => budget-- > 0;
  let explainedRepeat = false;

  const showRoute = () => {
    graph.mark(route, 'compare');
    for (let i = 0; i + 1 < route.length; i++) graph.markEdge(route[i], route[i + 1], 'active');
  };

  vars.set('calls', 0).set('repeated calls', 0);
  yield v.frame(
    10,
    `cheapest(city, left) is the lowest price from city to ${dst} with at most left flights. Ask for ${name(src, k + 1)} and try every flight out of every city, keeping no notes.`,
  );

  function* cheapest(city: number, left: number): Generator<Frame, Result, void> {
    const key = `${city},${left}`;
    const known = solved.get(key);
    if (known && known.calls > 1) {
      calls += known.calls;
      repeated += known.calls;
      vars.set('calls', big(calls)).set('repeated calls', big(repeated));
      if (live()) {
        route.push(city);
        showRoute();
        graph.mark(city, 'bad');
        vars.mark('repeated calls', 'bad');
        yield v.frame(
          23,
          explainedRepeat
            ? `${name(city, left)} again: its ${big(known.calls)} calls run once more and return ${show(known.value)}.`
            : `${name(city, left)} again, reached by a different route. It was fully solved before (${show(known.value)}), but plain recursion keeps no notes, so its whole subtree of ${big(known.calls)} calls runs again.`,
        );
        explainedRepeat = true;
        route.pop();
      }
      return known;
    }

    calls++;
    vars.set('calls', big(calls));
    route.push(city);
    stack.push(name(city, left));
    if (city === dst) {
      if (live()) {
        showRoute();
        graph.mark(city, 'found');
        yield v.frame(16, `${name(city, left)}: city ${city} is the destination, so there is nothing more to pay. Return 0.`);
      }
      stack.pop();
      route.pop();
      const result = { value: 0, calls: 1 };
      solved.set(key, result);
      return result;
    }
    if (left === 0) {
      if (live()) {
        showRoute();
        graph.mark(city, 'bad');
        yield v.frame(19, `${name(city, left)}: no flights left and city ${city} isn't ${dst}. Dead end, return ∞.`);
      }
      stack.pop();
      route.pop();
      const result = { value: Infinity, calls: 1 };
      solved.set(key, result);
      return result;
    }

    if (live()) {
      showRoute();
      graph.mark(city, 'active');
      yield v.frame(
        out[city].length > 0 ? 22 : 28,
        out[city].length > 0
          ? `${name(city, left)}: try ${out[city].length === 1 ? 'the only flight' : `each of the ${out[city].length} flights`} out of city ${city}, with ${left - 1} flight${left - 1 === 1 ? '' : 's'} left after it.`
          : `${name(city, left)}: no flight leaves city ${city}, so return ∞.`,
      );
    }

    let best = Infinity;
    let subtree = 1;
    for (const [to, price] of out[city]) {
      const rest = yield* cheapest(to, left - 1);
      subtree += rest.calls;
      const total = price + rest.value;
      const improves = rest.value !== Infinity && total < best;
      const old = best;
      if (improves) best = total;
      if (!live()) continue;
      showRoute();
      graph.mark(city, 'active').markEdge(city, to, improves ? 'found' : 'bad');
      vars.set('best', show(best)).mark('best', improves ? 'found' : 'compare');
      yield v.frame(
        rest.value === Infinity ? 24 : 25,
        rest.value === Infinity
          ? `Back in ${name(city, left)}: ${city} → ${to} leads nowhere within the limit (rest = ∞).`
          : improves
            ? `Back in ${name(city, left)}: ${city} → ${to} costs ${price} + ${rest.value} = ${total}${old === Infinity ? ', the first route found from here' : `, below ${old}`}.`
            : `Back in ${name(city, left)}: ${city} → ${to} costs ${price} + ${rest.value} = ${total}, not below ${best}.`,
      );
    }

    if (out[city].length > 0 && live()) {
      showRoute();
      graph.mark(city, best === Infinity ? 'bad' : 'found');
      yield v.frame(28, `${name(city, left)} = ${show(best)}. Return it to the caller.`);
    }
    stack.pop();
    route.pop();
    const result = { value: best, calls: subtree };
    solved.set(key, result);
    return result;
  }

  const best = yield* cheapest(src, k + 1);
  const answer = best.value === Infinity ? -1 : best.value;
  graph.mark(dst, answer === -1 ? 'bad' : 'found');
  vars.set('best', show(best.value)).mark('calls', 'active').mark('repeated calls', 'bad');
  yield v.frame(
    11,
    `${budget < 0 ? 'The animation skipped some steps. ' : ''}${answer === -1 ? `No route reaches ${dst} within ${k + 1} flight${k === 0 ? '' : 's'}, so return -1` : `The cheapest route costs ${answer}`}, after ${big(calls)} calls for at most ${n} × ${k + 2} different questions. On the 100-city stress map with k = 98 the calls grow like the routes: about 6·10²⁹, where the round-by-round table needs about 5·10⁵ steps.`,
  );
  return answer;
};

export default trace;
