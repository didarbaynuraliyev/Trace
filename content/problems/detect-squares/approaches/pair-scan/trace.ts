import type { TraceFn } from '@viz';

const FRAME_BUDGET = 1500;
const name = (x: number, y: number) => `${x},${y}`;
const show = (x: number, y: number) => `(${x}, ${y})`;
const plural = (k: number, word: string, many = `${word}s`) => `${k} ${k === 1 ? word : many}`;

const trace: TraceFn<{ ops: string[]; args: number[][][] }> = function* ({ ops, args }, v) {
  const calls = v.array('calls', ops.map((op, i) => (i === 0 ? 'new' : `${op}(${args[i][0].join(',')})`)));
  const plane = v.graph('plane  (stored points; q is the query, ×k = copies)');
  const list = v.array('points  (every copy, in the order added)', []);
  const table = v.map('counts  (point → copies)');
  const vars = v.vars();
  const counts = new Map<string, number>();
  const points: [number, number][] = [];
  const out: (number | null)[] = [null];
  const copyNumber = (index: number) =>
    points.slice(0, index + 1).filter(([x, y]) => x === points[index][0] && y === points[index][1]).length;
  let budget = FRAME_BUDGET;
  const live = () => budget-- > 0;
  let skipped = false;
  let checks = 0;

  calls.pointer('op', 0).keep(0, 'done');
  vars.set('pairs checked', 0);
  yield v.frame(5, 'Empty. Every added copy goes into a plain list, and a count map remembers how many copies each point has.');

  for (let i = 1; i < ops.length; i++) {
    const [px, py] = args[i][0];
    if (ops[i] === 'add') {
      const key = name(px, py);
      const fresh = !counts.has(key);
      if (fresh) plane.node(key, key, { x: px, y: py });
      const copies = (counts.get(key) ?? 0) + 1;
      counts.set(key, copies);
      points.push([px, py]);
      list.push(show(px, py));
      table.set(key, copies);
      if (copies > 1) plane.badge(key, `×${copies}`);
      out.push(null);
      if (live()) {
        calls.pointer('op', i).mark(i, 'active');
        list.mark(points.length - 1, 'found');
        table.mark(key, 'found');
        plane.mark(key, 'found');
        yield v.frame(
          10,
          fresh
            ? `Append ${show(px, py)} to the list and count its first copy`
            : `Append ${show(px, py)} again: the list now holds it ${copies} times, one entry per copy`,
        );
      } else skipped = true;
      calls.keep(i, 'done');
      continue;
    }

    const total = points.length;
    plane.node('q', 'q', { x: px, y: py });
    vars.set('query', show(px, py)).set('squares', 0);
    if (live()) {
      calls.pointer('op', i).mark(i, 'active');
      plane.mark('q', 'active');
      yield v.frame(
        16,
        `Count squares with a corner at ${show(px, py)}. Try every pair (a, b) of stored copies: a must be straight above or below q, b straight left or right of q, both the same distance away. With ${plural(total, 'copy', 'copies')} stored that is ${total} × ${total} = ${total * total} pairs.`,
      );
    } else skipped = true;

    let squares = 0;
    const found = new Set<string>();
    const rowCopies = points.filter(([, y]) => y === py);
    for (let ia = 0; ia < total; ia++) {
      const [ax, ay] = points[ia];
      const aKey = name(ax, ay);
      if (ax !== px || ay === py) {
        checks += total;
        if (live()) {
          list.pointer('a', ia).pointer('b', null).mark(ia, 'bad');
          plane.mark(aKey, 'muted').mark('q', 'active');
          vars.set('pairs checked', checks).mark('pairs checked', 'bad');
          const why =
            ax === px ? `${show(ax, ay)} is q itself, so a square through both would have side 0` : `${show(ax, ay)} is not in q's column`;
          yield v.frame(
            19,
            `a = ${why}. All ${plural(total, 'pair')} (a, b) fail the first test, but the loop still checks every b: ${total} wasted check${total === 1 ? '' : 's'}.`,
          );
        } else skipped = true;
        continue;
      }

      if (budget <= 0) {
        skipped = true;
        checks += total;
        for (const [bx] of rowCopies) {
          if (Math.abs(ay - py) === Math.abs(bx - px)) squares += counts.get(name(bx, ay)) ?? 0;
        }
        continue;
      }

      for (let ib = 0; ib < total; ib++) {
        const [bx, by] = points[ib];
        const bKey = name(bx, by);
        checks++;
        const up = Math.abs(ay - py);
        const across = Math.abs(bx - px);
        if (by !== py || up !== across) {
          if (live()) {
            list.pointer('a', ia).pointer('b', ib).mark(ia, 'active').mark(ib, 'bad');
            plane.mark(aKey, 'active').mark(bKey, 'muted').mark('q', 'active');
            vars.set('pairs checked', checks).mark('pairs checked', 'active');
            yield v.frame(
              by !== py ? 19 : 20,
              by !== py
                ? `a = ${show(ax, ay)} is in q's column, but b = ${show(bx, by)} is not in q's row`
                : `b = ${show(bx, by)} is in q's row, but ${across} across while a is ${up} up or down: the sides differ`,
            );
          } else skipped = true;
          continue;
        }
        const dKey = name(bx, ay);
        const copies = counts.get(dKey) ?? 0;
        squares += copies;
        if (live()) {
          list.pointer('a', ia).pointer('b', ib).mark(ia, 'active').mark(ib, 'active');
          const corners: [string, string][] = [
            ['q', aKey],
            [aKey, dKey],
            [dKey, bKey],
            [bKey, 'q'],
          ];
          for (const [from, to] of corners) {
            if ((from === 'q' || counts.has(from)) && (to === 'q' || counts.has(to))) {
              plane.edge(from, to).markEdge(from, to, copies > 0 ? 'found' : 'compare');
            }
          }
          plane.mark(aKey, copies > 0 ? 'found' : 'compare').mark(bKey, copies > 0 ? 'found' : 'compare');
          if (copies > 0) plane.mark(dKey, 'found');
          vars.set('pairs checked', checks).set('squares', squares).mark('squares', copies > 0 ? 'found' : 'active');
          const again = found.has(`${aKey}|${bKey}`);
          found.add(`${aKey}|${bKey}`);
          const aCopy = copyNumber(ia);
          const repeat = aCopy > 1 ? `this a is copy ${aCopy} of ${show(ax, ay)}` : `this b is copy ${copyNumber(ib)} of ${show(bx, by)}`;
          yield v.frame(
            21,
            copies > 0
              ? `a = ${show(ax, ay)} and b = ${show(bx, by)} are both ${up} away from q, so the fourth corner is ${show(bx, ay)}. It is stored ${plural(copies, 'time')}, so this pair adds ${copies}.${again ? ` The same square again, because ${repeat}: every copy makes its own pair.` : ''}`
              : `a = ${show(ax, ay)} and b = ${show(bx, by)} fit, but the fourth corner ${show(bx, ay)} is not stored, so this pair adds 0`,
          );
          for (const [from, to] of corners) plane.removeEdge(from, to);
        } else skipped = true;
      }
    }

    out.push(squares);
    vars.set('squares', squares).set('pairs checked', checks).mark('squares', 'found');
    list.pointer('a', null).pointer('b', null);
    if (live()) {
      yield v.frame(
        25,
        `Every pair was tried, so count(${px},${py}) returns ${squares}. This query alone checked ${total * total} pairs, and a list of 1500 copies would mean 2.25·10⁶ pairs per query.`,
      );
    } else skipped = true;
    calls.keep(i, 'done');
  }

  calls.pointer('op', null);
  vars.mark('pairs checked', 'bad');
  yield v.frame(
    null,
    `${skipped ? 'The animation skipped some steps. ' : ''}All calls answered after ${checks} pair checks in total. Guessing just the diagonal corner needs one look per distinct point instead.`,
  );
  return out;
};

export default trace;
