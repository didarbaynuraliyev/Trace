import type { Frame, TraceFn, Viz } from '@viz';

interface Input {
  points: number[][];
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
const wrap = (x: number) => (x < 0 ? `(${x})` : `${x}`);

function* run({ points }: Input, v: Viz): Generator<Frame, number, void> {
  const n = points.length;
  const name = (i: number) => `(${points[i][0]}, ${points[i][1]})`;
  const coords = v.array('points', points.map(([x, y]) => `${x},${y}`));
  const plane = v.graph('plane  (badge = best, gray link = cheapest link into the tree)');
  const best = new Array<number>(n).fill(Infinity);
  best[0] = 0;
  const row = v.array('best  (cheapest link from each point to the tree)', best.map(show));
  const vars = v.vars();
  const inTree = new Array<boolean>(n).fill(false);
  const parent = new Array<number>(n).fill(-1);
  let total = 0;
  let labelled = false;

  points.forEach(([x, y], i) => plane.node(i, i, { x, y }).badge(i, show(best[i])));
  vars.set('total', 0);
  yield v.frame(
    6,
    `Grow one connected tree, starting from point 0 for free. best[i] will hold the cheapest link from point i to any point already in the tree.`,
  );

  for (let added = 0; added < n; added++) {
    let pick = -1;
    for (let i = 0; i < n; i++) if (!inTree[i] && (pick === -1 || best[i] < best[pick])) pick = i;
    const others: number[] = [];
    for (let i = 0; i < n; i++) if (!inTree[i] && i !== pick) others.push(i);
    row.pointer('pick', pick).mark(pick, 'active').mark(others, 'compare');
    coords.pointer('pick', pick);
    plane.pointer('pick', pick).mark(pick, 'active').mark(others, 'compare');
    if (parent[pick] >= 0) plane.markEdge(parent[pick], pick, 'active');
    yield v.frame(
      12,
      added === 0
        ? `Nothing is in the tree yet, so point 0 with best = 0 starts it`
        : added === n - 1
          ? `${name(pick)} is the last point outside the tree. Its cheapest link costs ${best[pick]}.`
          : added === 1
            ? `Of the ${n - added} points outside the tree, ${name(pick)} has the cheapest link: ${best[pick]}. Every way to connect the outside costs at least that much, so taking it is always safe.`
            : `Of the ${n - added} points outside the tree, ${name(pick)} has the cheapest link: ${best[pick]}`,
    );

    inTree[pick] = true;
    total += best[pick];
    row.keep(pick, 'done');
    coords.keep(pick, 'done');
    plane.keep(pick, 'found').badge(pick, null);
    if (parent[pick] >= 0) plane.keepEdge(parent[pick], pick, 'found');
    vars.set('total', total).mark('total', 'active');
    yield v.frame(
      17,
      added === 0
        ? `Point 0 is the tree. total = 0`
        : `Add ${name(pick)} through the link ${parent[pick]}–${pick}. total = ${total - best[pick]} + ${best[pick]} = ${total}`,
    );

    for (let i = 0; i < n; i++) {
      if (inTree[i]) continue;
      const d = Math.abs(points[pick][0] - points[i][0]) + Math.abs(points[pick][1] - points[i][1]);
      const formula = `|${points[pick][0]} − ${wrap(points[i][0])}| + |${points[pick][1]} − ${wrap(points[i][1])}| = ${d}`;
      row.mark(i, 'active');
      plane.mark(i, 'active').mark(pick, 'compare');
      if (d < best[i]) {
        const old = best[i];
        best[i] = d;
        if (parent[i] >= 0) plane.removeEdge(parent[i], i).keepEdge(parent[i], i, null);
        parent[i] = pick;
        plane.edge(pick, i, d).markEdge(pick, i, 'active').badge(i, d);
        row.set(i, d).mark(i, 'found');
        const insight: boolean = !labelled && old !== Infinity;
        labelled ||= insight;
        yield v.frame(
          20,
          old === Infinity
            ? `Point ${i} is ${formula} away from ${pick}. It had no link to the tree yet, so best[${i}] = ${d}.`
            : `Point ${i} is only ${formula} away from the new point ${pick}, cheaper than its old link of ${old}. best[${i}] drops to ${d} and its link moves to ${pick}.`,
          insight ? 'insight' : undefined,
        );
      } else {
        yield v.frame(20, `Point ${i} is ${formula} away from ${pick}, no cheaper than its current link of ${best[i]}`);
      }
    }
  }

  row.pointer('pick', null);
  coords.pointer('pick', null);
  plane.pointer('pick', null);
  vars.mark('total', 'found');
  yield v.frame(
    24,
    n === 1
      ? `A single point needs no links, so the cost is 0`
      : `All ${n} points are connected by ${n - 1} links. The minimum total cost is ${total}.`,
  );
  return total;
}

const trace: TraceFn<Input> = (input, v) => capped(run(input, v));

export default trace;
