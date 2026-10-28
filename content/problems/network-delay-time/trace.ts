import type { Frame, TraceFn, Viz } from '@viz';

interface Input {
  times: number[][];
  n: number;
  k: number;
}

interface Entry {
  node: number;
  time: number;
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

const before = (a: Entry, b: Entry) => a.time - b.time;

function offer(heap: Entry[], x: Entry) {
  let i = heap.length;
  heap.push(x);
  while (i > 0) {
    const parent = (i - 1) >>> 1;
    if (before(x, heap[parent]) >= 0) break;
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
    if (right < size && before(heap[child], heap[right]) > 0) child = right;
    if (before(x, heap[child]) <= 0) break;
    heap[i] = heap[child];
    i = child;
  }
  heap[i] = x;
  return top;
}

function* run({ times, n, k }: Input, v: Viz): Generator<Frame, number, void> {
  const graph = v.graph('network  (badge = earliest arrival known so far)', { directed: true });
  const tree = v.tree('min-heap of pending arrivals  (node@time, earliest on top)');
  const vars = v.vars();
  const heap: Entry[] = [];
  const draw = () => tree.setLevelOrder(heap.map((e) => `${e.node}@${e.time}`));
  const links: number[][][] = Array.from({ length: n + 1 }, () => []);
  const parent = new Array<number>(n + 1).fill(0);
  const settled = new Array<boolean>(n + 1).fill(false);

  for (let i = 1; i <= n; i++) graph.node(i).badge(i, '∞');
  for (const [u, to, w] of times) {
    links[u].push([to, w]);
    graph.edge(u, to, w);
  }
  yield v.frame(3, `Group the ${times.length} links by the node they leave. No node has heard anything yet, so every arrival time is ∞.`);

  const dist = new Array<number>(n + 1).fill(Infinity);
  dist[k] = 0;
  offer(heap, { node: k, time: 0 });
  draw();
  graph.badge(k, 't=0').mark(k, 'active');
  yield v.frame(8, `The signal leaves node ${k} at time 0, so the heap starts with ${k}@0`);

  let reached = 0;
  let latest = 0;
  let labelled = false;
  vars.set('reached', 0).set('latest', 0);
  while (heap.length > 0) {
    const { node, time } = poll(heap);
    draw();
    graph.pointer('node', node).mark(node, 'active');
    if (time > dist[node]) {
      graph.mark(node, 'bad');
      yield v.frame(16, `${node}@${time} is stale: node ${node} was already settled at time ${dist[node]}, so skip it`);
      continue;
    }
    reached++;
    latest = time;
    settled[node] = true;
    graph.keep(node, 'done');
    vars.set('reached', reached).set('latest', latest).mark('latest', 'active');
    yield v.frame(
      19,
      node === k
        ? `Pop ${node}@${time}: the starting node is settled at time ${time}`
        : reached === 2
          ? `${node}@${time} is the earliest entry left. Any other route to ${node} would pass through a later entry, and links never go back in time, so node ${node} is settled at ${time}.`
          : `${node}@${time} is the earliest entry left, so node ${node} is settled at ${time}`,
    );
    for (const [next, w] of links[node]) {
      const arrival = time + w;
      if (arrival < dist[next]) {
        const old = dist[next];
        if (parent[next]) graph.keepEdge(parent[next], next, null);
        parent[next] = node;
        dist[next] = arrival;
        offer(heap, { node: next, time: arrival });
        const ids = draw();
        tree.mark(ids[heap.findIndex((e) => e.node === next && e.time === arrival)], 'active');
        graph.badge(next, `t=${arrival}`).mark(next, 'compare').markEdge(node, next, 'found').keepEdge(node, next, 'found');
        const insight: boolean = !labelled && old !== Infinity;
        labelled ||= insight;
        yield v.frame(
          25,
          old === Infinity
            ? `First news for node ${next}: ${time} + ${w} = ${arrival}. Push ${next}@${arrival}.`
            : `${time} + ${w} = ${arrival} beats the ${old} that node ${next} had. Push ${next}@${arrival}; the old ${next}@${old} stays in the heap and will be skipped.`,
          insight ? 'insight' : undefined,
        );
      } else {
        graph.mark(next, 'compare').markEdge(node, next, 'bad');
        yield v.frame(
          23,
          settled[next]
            ? `Node ${next} is already settled at ${dist[next]}, and ${time} + ${w} = ${arrival} can't beat it`
            : `${time} + ${w} = ${arrival} is no better than the ${dist[next]} node ${next} already has, so this link changes nothing`,
        );
      }
    }
  }

  graph.pointer('node', null);
  vars.mark('reached', reached === n ? 'found' : 'bad');
  if (reached === n) {
    for (let i = 1; i <= n; i++) if (dist[i] === latest) graph.mark(i, 'found');
    yield v.frame(29, `All ${n} nodes are settled. The last one hears the signal at time ${latest}.`);
    return latest;
  }
  const missing: number[] = [];
  for (let i = 1; i <= n; i++) {
    if (dist[i] === Infinity) {
      missing.push(i);
      graph.keep(i, 'bad');
    }
  }
  yield v.frame(
    29,
    `The heap ran dry with only ${reached} of ${n} nodes settled. Node${missing.length > 1 ? 's' : ''} ${missing.join(', ')} can never hear the signal, so the answer is -1.`,
  );
  return -1;
}

const trace: TraceFn<Input> = (input, v) => capped(run(input, v));

export default trace;
