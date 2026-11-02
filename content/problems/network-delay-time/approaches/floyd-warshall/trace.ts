import type { Frame, TraceFn, Viz } from '@viz';

interface Input {
  times: number[][];
  n: number;
  k: number;
}

const LIMIT = 1500;
const show = (d: number) => (d === Infinity ? '∞' : d);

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

function* run({ times, n, k }: Input, v: Viz): Generator<Frame, number, void> {
  const graph = v.graph('network', { directed: true });
  for (let i = 1; i <= n; i++) graph.node(i);
  for (const [u, to, w] of times) graph.edge(u, to, w);
  const names = Array.from({ length: n }, (_, i) => String(i + 1));
  const dist: number[][] = Array.from({ length: n + 1 }, () => new Array<number>(n + 1).fill(Infinity));
  for (let i = 1; i <= n; i++) dist[i][i] = 0;
  const table = v.grid(
    'dist  (row = from, column = to)',
    names.map((_, r) => names.map((__, c) => (r === c ? 0 : '∞'))),
    { rowLabels: names, colLabels: names },
  );
  const cell = (from: number, to: number) => [from - 1, to - 1] as const;
  const vars = v.vars();
  let relaxations = 0;
  vars.set('relaxations', 0);
  yield v.frame(
    8,
    `One cell for every pair of nodes, ${n} × ${n} = ${n * n} in all. Staying put costs 0; every other time starts at ∞.`,
  );

  for (const [u, to, w] of times) {
    dist[u][to] = w;
    table.set(...cell(u, to), w).mark(...cell(u, to), 'active');
  }
  yield v.frame(11, `Each link fills its own cell. So far a route may not pass through any other node.`);

  let first = true;
  for (let via = 1; via <= n; via++) {
    graph.pointer('via', via).mark(via, 'active');
    for (let i = 1; i <= n; i++) {
      if (i !== via) table.mark(...cell(i, via), 'compare').mark(...cell(via, i), 'compare');
    }
    vars.set('via', via).mark('via', 'active');
    yield v.frame(
      13,
      via === 1
        ? `Now also allow routes through node 1. For every pair, is from → 1 → to faster than the best known from → to? Column 1 holds the first half of each detour, row 1 the second half.`
        : `Also allow node ${via} as a stop. The times in the table may already stop at ${via === 2 ? 'node 1' : `nodes 1..${via - 1}`}, so a detour through ${via} can chain onto them.`,
    );

    let improved = 0;
    for (let from = 1; from <= n; from++) {
      for (let to = 1; to <= n; to++) {
        relaxations++;
        const detour = dist[from][via] + dist[via][to];
        if (detour < dist[from][to]) {
          const old = dist[from][to];
          dist[from][to] = detour;
          improved++;
          table.set(...cell(from, to), detour).mark(...cell(from, to), 'active');
          table.mark(...cell(from, via), 'compare').mark(...cell(via, to), 'compare');
          graph.pointer('via', via).mark(via, 'active').mark(from, 'compare').mark(to, 'compare');
          vars.set('relaxations', relaxations);
          yield v.frame(
            17,
            `${from} → ${via} → ${to} takes ${dist[from][via]} + ${dist[via][to]} = ${detour}, ${old === Infinity ? `the first route from ${from} to ${to}` : `faster than ${old}`}.${first ? ' A table cell only ever goes down.' : ''}`,
          );
          first = false;
        }
      }
    }
    graph.pointer('via', via).mark(via, 'active');
    vars.set('relaxations', relaxations).mark('relaxations', 'active');
    yield v.frame(
      13,
      improved === 0
        ? `All ${n * n} pairs checked through node ${via}: none got faster. They still had to be checked.`
        : `All ${n * n} pairs checked through node ${via}: ${improved} got faster.`,
    );
  }
  graph.pointer('via', null);

  let latest = 0;
  for (let node = 1; node <= n; node++) {
    latest = Math.max(latest, dist[k][node]);
    table.mark(...cell(k, node), 'found');
  }
  if (latest === Infinity) {
    const missing: number[] = [];
    for (let node = 1; node <= n; node++) {
      if (dist[k][node] === Infinity) {
        missing.push(node);
        table.mark(...cell(k, node), 'bad');
        graph.keep(node, 'bad');
      }
    }
    yield v.frame(
      26,
      `Row ${k} holds the times from node ${k}. Node${missing.length > 1 ? 's' : ''} ${missing.join(', ')} ${missing.length > 1 ? 'are' : 'is'} still ∞, so the answer is -1. The other ${n - 1} rows were computed for nothing.`,
    );
    return -1;
  }
  for (let node = 1; node <= n; node++) if (dist[k][node] === latest) graph.mark(node, 'found');
  vars.set('latest', latest).mark('latest', 'found');
  yield v.frame(
    26,
    `Row ${k} holds the times from node ${k}: ${names.map((_, c) => show(dist[k][c + 1])).join(', ')}. The largest is ${latest}. The other ${n - 1} rows were computed for nothing, and with 2·10⁴ nodes the table would hold 4·10⁸ cells.`,
  );
  return latest;
}

const trace: TraceFn<Input> = (input, v) => capped(run(input, v));

export default trace;
