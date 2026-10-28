import type { TraceFn } from '@viz';

const name = (x: number, y: number) => `${x},${y}`;
const show = (x: number, y: number) => `(${x}, ${y})`;

const trace: TraceFn<{ ops: string[]; args: number[][][] }> = function* ({ ops, args }, v) {
  const calls = v.array('calls', ops.map((op, i) => (i === 0 ? 'new' : `${op}(${args[i][0].join(',')})`)));
  const plane = v.graph('plane  (stored points; q is the query, ×k = copies)');
  const table = v.map('counts  (point → copies)');
  const vars = v.vars();
  const counts = new Map<string, number>();
  const points: [number, number][] = [];
  const out: (number | null)[] = [null];
  let labelled = false;

  calls.pointer('op', 0).keep(0, 'done');
  yield v.frame(5, 'Empty. Points will be kept twice: a list of distinct points to loop over, and a count of copies for each one.');

  for (let i = 1; i < ops.length; i++) {
    const [px, py] = args[i][0];
    calls.pointer('op', i).mark(i, 'active');
    if (ops[i] === 'add') {
      const key = name(px, py);
      const fresh = !counts.has(key);
      if (fresh) {
        points.push([px, py]);
        plane.node(key, key, { x: px, y: py });
      }
      const copies = (counts.get(key) ?? 0) + 1;
      counts.set(key, copies);
      table.set(key, copies).mark(key, 'found');
      plane.mark(key, 'found');
      if (copies > 1) plane.badge(key, `×${copies}`);
      out.push(null);
      yield v.frame(
        fresh ? 11 : 13,
        fresh
          ? `${show(px, py)} is new: add it to the list of distinct points with 1 copy`
          : `${show(px, py)} is already stored, so only its count grows, to ${copies}. Every copy can be picked separately, so it forms its own squares.`,
      );
      calls.keep(i, 'done');
      continue;
    }

    plane.node('q', 'q', { x: px, y: py }).mark('q', 'active');
    vars.set('query', show(px, py)).set('squares', 0);
    yield v.frame(
      19,
      `Count squares with a corner at ${show(px, py)}. Each such square has exactly one corner diagonally opposite the query, so try every stored point as that diagonal corner.`,
    );

    let squares = 0;
    for (const [x, y] of points) {
      const corner = name(x, y);
      plane.mark(corner, 'active');
      if (x === px || Math.abs(x - px) !== Math.abs(y - py)) {
        plane.mark(corner, 'muted');
        const reason =
          x === px && y === py
            ? `${show(x, y)} is the query point itself: a square needs a positive side, so it can't be the diagonal corner`
            : x === px
              ? `${show(x, y)} is in the query's column, so a square through both would have width 0`
              : `${show(x, y)} is ${Math.abs(x - px)} across but ${Math.abs(y - py)} up or down from the query: not on a diagonal`;
        yield v.frame(23, reason);
        continue;
      }
      const sideA = name(x, py);
      const sideB = name(px, y);
      const cd = counts.get(corner) ?? 0;
      const ca = counts.get(sideA) ?? 0;
      const cb = counts.get(sideB) ?? 0;
      const ways = cd * ca * cb;
      squares += ways;
      plane.edge('q', corner).markEdge('q', corner, 'muted');
      for (const [a, b] of [
        ['q', sideA],
        [sideA, corner],
        [corner, sideB],
        [sideB, 'q'],
      ]) {
        if ((a === 'q' || counts.has(a)) && (b === 'q' || counts.has(b))) plane.edge(a, b).markEdge(a, b, ways > 0 ? 'found' : 'compare');
      }
      if (ca > 0) plane.mark(sideA, ways > 0 ? 'found' : 'compare');
      if (cb > 0) plane.mark(sideB, ways > 0 ? 'found' : 'compare');
      plane.mark(corner, ways > 0 ? 'found' : 'compare');
      vars.set('squares', squares).mark('squares', ways > 0 ? 'found' : 'active');
      const side = Math.abs(x - px);
      const missing = [ca === 0 ? show(x, py) : null, cb === 0 ? show(px, y) : null].filter((s) => s !== null);
      const insight: boolean = !labelled && ways > 0;
      labelled ||= insight;
      const note =
        ways > 0
          ? `${show(x, y)} is a diagonal corner, side ${side}. ${insight ? 'One diagonal corner fixes the whole square: the' : 'The'} other corners must be ${show(x, py)} and ${show(px, y)}. Copies: ${cd} × ${ca} × ${cb} = ${ways} square${ways === 1 ? '' : 's'}.`
          : `${show(x, y)} is a diagonal corner, side ${side}, but ${missing.join(' and ')} ${missing.length === 1 ? 'is' : 'are'} not stored, so the product is 0`;
      yield v.frame(26, note, insight ? 'insight' : undefined);
      plane.removeEdge('q', corner);
      for (const [a, b] of [
        ['q', sideA],
        [sideA, corner],
        [corner, sideB],
        [sideB, 'q'],
      ]) {
        plane.removeEdge(a, b);
      }
    }

    out.push(squares);
    vars.set('squares', squares).mark('squares', 'found');
    yield v.frame(30, `Every stored point was tried as the diagonal corner, so count(${px},${py}) returns ${squares}`);
    calls.keep(i, 'done');
  }
  calls.pointer('op', null);
  return out;
};

export default trace;
