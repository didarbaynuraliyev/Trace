import type { TraceFn } from '@viz';

const FRAME_BUDGET = 1500;
const SHOWN_LINKS = 120;
const wrap = (x: number) => (x < 0 ? `(${x})` : `${x}`);

const trace: TraceFn<{ points: number[][] }> = function* ({ points }, v) {
  const n = points.length;
  const m = (n * (n - 1)) / 2;
  const plane = v.graph('plane  (green = links taken so far)');
  const shown = Math.min(m, SHOWN_LINKS);
  const row = v.array(
    m > shown ? `links  (cost: a–b; first ${shown} of ${m})` : 'links  (cost: a–b)',
    new Array<string | null>(shown).fill(null),
  );
  const parentRow = v.array('parent  (a point whose parent is itself is the root of its group)', new Array<number>(n).fill(0));
  const vars = v.vars();
  const show = (i: number) => i < shown;
  let budget = FRAME_BUDGET;
  const live = () => budget-- > 0;

  points.forEach(([x, y], i) => plane.node(i, i, { x, y }));
  vars.set('links built', 0);
  yield v.frame(
    4,
    n === 1
      ? 'A single point has no pairs, so the list of links stays empty.'
      : `Kruskal works on a list of every possible link. With ${n} points that is ${n} · ${n - 1} / 2 = ${m} links, all built before the first one is used.`,
  );

  const links: [number, number, number][] = [];
  for (let a = 0; a < n; a++) {
    for (let b = a + 1; b < n; b++) {
      const d = Math.abs(points[a][0] - points[b][0]) + Math.abs(points[a][1] - points[b][1]);
      links.push([d, a, b]);
      const index = links.length - 1;
      if (show(index)) row.set(index, `${d}: ${a}–${b}`);
      vars.set('links built', links.length);
      if (!live()) continue;
      if (show(index)) row.mark(index, 'active');
      plane.mark(a, 'compare').mark(b, 'active');
      vars.mark('links built', 'active');
      yield v.frame(
        7,
        `Link ${a}–${b} costs |${points[a][0]} − ${wrap(points[b][0])}| + |${points[a][1]} − ${wrap(points[b][1])}| = ${d}. Store it${index === m - 1 ? `: that is all ${m}` : ''}.`,
      );
    }
  }

  links.sort((x, y) => x[0] - y[0]);
  for (let i = 0; i < shown; i++) row.set(i, `${links[i][0]}: ${links[i][1]}–${links[i][2]}`);
  if (m > 0 && live()) {
    yield v.frame(
      10,
      `Sort all ${m} links by cost, cheapest first. List.sort is stable, so equal costs keep their order. ${m < 32 ? 'Java sorts fewer than 32 items by insertion. ' : ''}At 2000 points this sorts about 2·10⁶ links with about 4·10⁷ comparisons.`,
    );
  }

  const parent = Array.from({ length: n }, (_, i) => i);
  parentRow.setAll(parent);
  if (live()) {
    yield v.frame(13, 'Every point starts as a group of its own: parent[i] = i.');
  }

  const find = (x: number) => {
    const moved: number[] = [];
    while (parent[x] !== x) {
      if (parent[parent[x]] !== parent[x]) moved.push(x);
      parent[x] = parent[parent[x]];
      x = parent[x];
    }
    return { root: x, moved };
  };

  let total = 0;
  let used = 0;
  vars.set('total', 0).set('used', 0);
  for (let i = 0; i < links.length; i++) {
    const [d, a, b] = links[i];
    if (used === n - 1) {
      const left = links.length - i;
      for (let j = i; j < shown; j++) row.keep(j, 'bad');
      vars.mark('used', 'found');
      if (live()) {
        yield v.frame(
          19,
          `used = ${used} = n − 1, so the tree is complete: stop. The other ${left} link${left === 1 ? ' was' : 's were'} measured, stored and sorted for nothing.`,
        );
      }
      break;
    }
    const first = find(a);
    const second = find(b);
    const moved = [...first.moved, ...second.moved];
    for (const x of moved) parentRow.set(x, parent[x]);
    if (moved.length > 0 && live()) {
      parentRow.mark(moved, 'active');
      yield v.frame(
        34,
        `While finding the roots, ${moved.join(', ')} skip${moved.length === 1 ? 's' : ''} a level: parent[x] = parent[parent[x]] halves the path for later finds.`,
      );
    }
    if (first.root !== second.root) {
      parent[first.root] = second.root;
      total += d;
      used++;
      parentRow.set(first.root, second.root);
      if (show(i)) row.keep(i, 'found');
      plane.edge(a, b, d).keepEdge(a, b, 'found');
      vars.set('total', total).set('used', used);
      if (!live()) continue;
      if (show(i)) row.mark(i, 'active');
      parentRow.mark(first.root, 'found');
      plane.mark(a, 'active').mark(b, 'active');
      vars.mark('total', 'active');
      yield v.frame(
        25,
        `Next cheapest is ${a}–${b} for ${d}. Their roots ${first.root} and ${second.root} differ, so it joins two groups: take it, parent[${first.root}] = ${second.root}, total = ${total - d} + ${d} = ${total}.`,
      );
    } else {
      if (show(i)) row.keep(i, 'muted');
      if (!live()) continue;
      if (show(i)) row.mark(i, 'bad');
      plane.edge(a, b, d).markEdge(a, b, 'bad').mark(a, 'compare').mark(b, 'compare');
      yield v.frame(
        23,
        `${a}–${b} for ${d}: both points already have root ${first.root}, so they are connected and this link would close a cycle. Skip it.`,
      );
      plane.removeEdge(a, b);
    }
  }

  vars.mark('total', 'found');
  yield v.frame(
    29,
    n === 1
      ? 'A single point needs no links, so the cost is 0.'
      : `${budget < 0 ? 'The animation skipped some steps. ' : ''}${n - 1} links join all ${n} points for ${total}. Kruskal stored all ${m} links to get there; at 2000 points that is 2·10⁶ arrays (about 70 MB) and a full sort, where Prim's array keeps just one cheapest link per point.`,
  );
  return total;
};

export default trace;
