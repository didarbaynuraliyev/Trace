import type { TraceFn } from '@viz';

interface Input {
  n: number;
  flights: number[][];
  src: number;
  dst: number;
  k: number;
}

interface Entry {
  price: number;
  city: number;
  used: number;
}

const FRAME_BUDGET = 1500;
const SHOWN_ENTRIES = 63;
const show = (x: number) => (x === Infinity ? '∞' : x);
const label = (e: Entry) => `${e.price}→${e.city}/${e.used}`;
const flightsWord = (count: number) => `${count} flight${count === 1 ? '' : 's'}`;

function offer(heap: Entry[], x: Entry) {
  let i = heap.length;
  heap.push(x);
  while (i > 0) {
    const parent = (i - 1) >>> 1;
    if (x.price >= heap[parent].price) break;
    heap[i] = heap[parent];
    i = parent;
  }
  heap[i] = x;
}

function poll(heap: Entry[]): Entry {
  const top = heap[0];
  const x = heap.pop()!;
  const size = heap.length;
  if (size === 0) return top;
  let i = 0;
  const half = size >>> 1;
  while (i < half) {
    let child = 2 * i + 1;
    const right = child + 1;
    if (right < size && heap[child].price > heap[right].price) child = right;
    if (x.price <= heap[child].price) break;
    heap[i] = heap[child];
    i = child;
  }
  heap[i] = x;
  return top;
}

const trace: TraceFn<Input> = function* ({ n, flights, src, dst, k }, v) {
  const graph = v.graph('flights', { directed: true });
  const fewest = new Array<number>(n).fill(Infinity);
  const row = v.array('fewestFlights  (fewest flights a city was expanded with)', fewest.map(show));
  const tree = v.tree('heap  (price→city/flights used, cheapest on top)');
  const vars = v.vars();
  const out: [number, number][][] = Array.from({ length: n }, () => []);
  for (const [from, to, price] of flights) out[from].push([to, price]);
  for (let i = 0; i < n; i++) graph.node(i);
  for (const [from, to, price] of flights) graph.edge(from, to, price);
  graph.pointer('src', src).pointer('dst', dst);

  const heap: Entry[] = [];
  let budget = FRAME_BUDGET;
  const live = () => budget-- > 0;
  const draw = () => tree.setLevelOrder(heap.slice(0, SHOWN_ENTRIES).map(label));
  const relaxations = (k + 1) * flights.length;
  offer(heap, { price: 0, city: src, used: 0 });
  let pushes = 1;
  let skipped = 0;
  let largest = 1;
  draw();
  vars.set('pushes', 1).set('skipped pops', 0);
  yield v.frame(
    13,
    `Push ${label(heap[0])}: city ${src} costs 0 with 0 flights. Pop the cheapest entry each time. Unlike plain Dijkstra, a city may be expanded again later if it arrives with fewer flights, because those could still reach ${dst} within ${flightsWord(k + 1)}.`,
  );

  let explainedSkip = false;
  while (heap.length > 0) {
    const top = poll(heap);
    const { price, city, used } = top;
    if (city === dst) {
      draw();
      graph.mark(city, 'found');
      vars.mark('pushes', 'active');
      yield v.frame(
        20,
        `${budget < 0 ? 'The animation skipped some steps. ' : ''}Pop ${label(top)}: city ${dst} is the destination, and every entry left in the heap costs at least ${price}, so return ${price}. That took ${pushes} pushes with up to ${largest} entries in the heap; Bellman-Ford does ${relaxations} relaxations with two arrays of ${n} prices.`,
      );
      return price;
    }
    if (used >= fewest[city] || used === k + 1) {
      skipped++;
      vars.set('skipped pops', skipped);
      if (!live()) continue;
      draw();
      graph.mark(city, 'bad');
      vars.mark('skipped pops', 'bad');
      const reason =
        used === k + 1
          ? `it has already used ${k === 0 ? 'its only allowed flight' : `all ${k + 1} allowed flights`}, so it can't fly on`
          : `city ${city} was already expanded with ${flightsWord(fewest[city])} at a price no higher, so arriving now with ${flightsWord(used)} can't do better`;
      yield v.frame(
        23,
        explainedSkip ? `Pop ${label(top)}: ${reason}. Skip.` : `Pop ${label(top)}: ${reason}. Skip it: this entry was pushed and popped for nothing.`,
      );
      explainedSkip = true;
      continue;
    }

    const before = fewest[city];
    fewest[city] = used;
    row.set(city, used);
    if (live()) {
      draw();
      graph.mark(city, 'active');
      row.mark(city, 'active');
      yield v.frame(
        25,
        before === Infinity
          ? `Pop ${label(top)}: city ${city} hasn't been expanded yet, so expand it now. fewestFlights[${city}] = ${used}.`
          : `Pop ${label(top)}: city ${city} was expanded before with ${flightsWord(before)}, at a price no higher. With only ${flightsWord(used)} it may still reach ${dst} where that visit couldn't, so expand it again. fewestFlights[${city}] = ${used}.`,
      );
    }

    const fresh = new Set<Entry>();
    for (const [to, cost] of out[city]) {
      const entry = { price: price + cost, city: to, used: used + 1 };
      offer(heap, entry);
      fresh.add(entry);
      pushes++;
    }
    largest = Math.max(largest, heap.length);
    vars.set('pushes', pushes);
    if (fresh.size === 0 || !live()) continue;
    const ids = draw();
    heap.slice(0, SHOWN_ENTRIES).forEach((e, i) => {
      if (fresh.has(e)) tree.mark(ids[i], 'active');
    });
    graph.mark(city, 'active');
    for (const [to] of out[city]) graph.markEdge(city, to, 'active');
    vars.mark('pushes', 'active');
    yield v.frame(
      27,
      `Push one entry per flight out of city ${city}, each with one more flight used: ${[...fresh].map(label).join(', ')}.`,
    );
  }

  graph.mark(dst, 'bad');
  yield v.frame(
    30,
    `${budget < 0 ? 'The animation skipped some steps. ' : ''}The heap ran dry without ever popping city ${dst}: no route with at most ${flightsWord(k + 1)} reaches it, so return -1.`,
  );
  return -1;
};

export default trace;
