import type { Frame, TraceFn, Viz } from '@viz';

interface Input {
  times: number[][];
  n: number;
  k: number;
}

const LIMIT = 1500;
const show = (d: number) => (d === Infinity ? '∞' : String(d));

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
  const graph = v.graph('network  (badge = best arrival time so far)', { directed: true });
  const links = v.array('times  (relaxed in this order, every round)', times.map(([u, to, w]) => `${u}→${to} (${w})`));
  const vars = v.vars();
  for (let i = 1; i <= n; i++) graph.node(i).badge(i, '∞');
  for (const [u, to, w] of times) graph.edge(u, to, w);

  const dist = new Array<number>(n + 1).fill(Infinity);
  dist[k] = 0;
  graph.badge(k, 't=0').mark(k, 'active');
  let relaxations = 0;
  vars.set('relaxations', 0);
  yield v.frame(
    5,
    `Only node ${k} knows a time so far: 0. Instead of picking the next node cleverly, relax every link, over and over, until no time improves.`,
  );

  let finished = false;
  for (let round = 1; round < n; round++) {
    let changed = false;
    links.pointer('link', null);
    vars.set('round', round).set('changed', false).mark('round', 'active');
    yield v.frame(
      7,
      round === 1
        ? `Round 1 of at most n − 1 = ${n - 1}. A shortest route uses at most ${n - 1} links, and each round pushes every route at least one more link forward.`
        : `Round ${round}: round ${round - 1} improved something, so check all ${times.length} links again.`,
    );

    for (let index = 0; index < times.length; index++) {
      const [u, to, w] = times[index];
      relaxations++;
      links.pointer('link', index).mark(index, 'active');
      graph.markEdge(u, to, 'active').mark(u, 'compare');
      vars.set('relaxations', relaxations);
      if (dist[u] === Infinity) {
        graph.markEdge(u, to, 'muted');
        yield v.frame(9, `Node ${u} hasn't heard the signal yet, so ${u}→${to} has nothing to pass on.`);
        continue;
      }
      const arrival = dist[u] + w;
      if (arrival < dist[to]) {
        const old = dist[to];
        dist[to] = arrival;
        changed = true;
        graph.badge(to, `t=${arrival}`).mark(to, 'active').markEdge(u, to, 'found');
        vars.set('changed', true).mark('changed', 'active');
        yield v.frame(
          10,
          old === Infinity
            ? `${dist[u]} + ${w} = ${arrival}: first time heard for node ${to}.`
            : `${dist[u]} + ${w} = ${arrival} beats the ${old} that node ${to} had, so lower it. Nothing is final in Bellman-Ford until a whole round changes nothing.`,
        );
      } else {
        graph.mark(to, 'compare').markEdge(u, to, 'bad');
        yield v.frame(9, `${dist[u]} + ${w} = ${arrival} is no better than ${show(dist[to])} at node ${to}.`);
      }
    }

    links.pointer('link', null);
    if (!changed) {
      vars.mark('changed', 'bad').mark('relaxations', 'active');
      yield v.frame(
        15,
        `Round ${round} improved nothing, and the next round would see exactly the same times, so stop early after ${relaxations} relaxations.`,
      );
      finished = true;
      break;
    }
  }
  if (!finished) {
    links.pointer('link', null);
    vars.mark('relaxations', 'active');
    yield v.frame(18, `That was round ${n - 1}, the most any shortest route can need, so every time is final.`);
  }

  let latest = 0;
  for (let node = 1; node <= n; node++) latest = Math.max(latest, dist[node]);
  if (latest === Infinity) {
    const missing: number[] = [];
    for (let i = 1; i <= n; i++) {
      if (dist[i] === Infinity) {
        missing.push(i);
        graph.keep(i, 'bad');
      }
    }
    yield v.frame(
      22,
      `Node${missing.length > 1 ? 's' : ''} ${missing.join(', ')} still ${missing.length > 1 ? 'have' : 'has'} ∞: no route reaches ${missing.length > 1 ? 'them' : 'it'}, so the answer is -1.`,
    );
    return -1;
  }
  for (let i = 1; i <= n; i++) if (dist[i] === latest) graph.mark(i, 'found');
  vars.set('latest', latest).mark('latest', 'found');
  yield v.frame(
    22,
    `The largest time is ${latest}, so the last node hears the signal at ${latest}. That took ${relaxations} relaxations. With 2·10⁴ nodes and 2·10⁵ links it can take about 4·10⁹.`,
  );
  return latest;
}

const trace: TraceFn<Input> = (input, v) => capped(run(input, v));

export default trace;
