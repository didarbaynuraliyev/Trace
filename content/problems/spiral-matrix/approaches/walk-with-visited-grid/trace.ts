import type { TraceFn } from '@viz';

const indices = (n: number) => Array.from({ length: n }, (_, i) => String(i));
const DR = [0, 1, 0, -1];
const DC = [1, 0, -1, 0];
const NAMES = ['right', 'down', 'left', 'up'];
const heading = (dir: number) => `${dir} (${NAMES[dir]})`;

const trace: TraceFn<{ matrix: number[][] }> = function* ({ matrix }, v) {
  const rows = matrix.length;
  const cols = matrix[0].length;
  const grid = v.grid('matrix', matrix, { rowLabels: indices(rows), colLabels: indices(cols) });
  const seen = v.grid(
    'visited  (✓ = true; a second rows × cols grid)',
    matrix.map((row) => row.map(() => null)),
    { rowLabels: indices(rows), colLabels: indices(cols) },
  );
  const vars = v.vars();
  const out = v.array('order', []);
  const visited = matrix.map((row) => row.map(() => false));
  const order: number[] = [];
  const total = rows * cols;
  let r = 0;
  let c = 0;
  let dir = 0;
  vars.set('dir', heading(dir)).set('extra booleans', total).mark('extra booleans', 'bad');
  yield v.frame(
    7,
    `Simulate a walker that starts at (0, 0) heading right and turns clockwise whenever the next cell is off the grid or already visited. Knowing what is visited takes a ${rows} × ${cols} grid of booleans: ${total} extra values.`,
  );

  let turnedAtEdge = false;
  let turnedAtVisited = false;
  for (let step = 0; step < total; step++) {
    const value = matrix[r][c];
    order.push(value);
    out.push(value).mark(out.length - 1, 'found');
    visited[r][c] = true;
    grid.pointer('walker', r, c).mark(r, c, 'active').keep(r, c, 'done');
    seen.set(r, c, '✓').mark(r, c, 'active').keep(r, c, 'done');
    vars.set('step', step).set('r', r).set('c', c);
    let nr = r + DR[dir];
    let nc = c + DC[dir];
    const offGrid = nr < 0 || nr >= rows || nc < 0 || nc >= cols;
    const blocked = offGrid || visited[nr][nc];
    const lastStep = step === total - 1;
    yield v.frame(
      14,
      step === 0
        ? `Add ${value} to the order and set visited[0][0] = true, so the walker never comes back here.`
        : lastStep
          ? `Add ${value} and mark (${r}, ${c}) visited. That was step ${step + 1} of ${total}, the last one.`
          : `Add ${value}, mark (${r}, ${c}) visited`,
    );

    if (blocked) {
      const was = dir;
      dir = (dir + 1) % 4;
      if (!lastStep) {
        if (!offGrid) {
          grid.mark(nr, nc, 'bad');
          seen.mark(nr, nc, 'bad');
        }
        const reason = offGrid
          ? `(${nr}, ${nc}) is off the grid`
          : `visited[${nr}][${nc}] is already true`;
        const first = offGrid ? !turnedAtEdge : !turnedAtVisited;
        if (offGrid) turnedAtEdge = true;
        else turnedAtVisited = true;
        nr = r + DR[dir];
        nc = c + DC[dir];
        grid.mark(nr, nc, 'compare');
        vars.set('dir', heading(dir)).mark('dir', 'active');
        yield v.frame(
          18,
          first && offGrid
            ? `Heading ${NAMES[was]}, the next cell would be (${r + DR[was]}, ${c + DC[was]}), but ${reason}. Turn clockwise: dir = (${was} + 1) % 4 = ${dir}, ${NAMES[dir]}. The next cell is (${nr}, ${nc}).`
            : first
              ? `Heading ${NAMES[was]}, the next cell would be (${r + DR[was]}, ${c + DC[was]}), but ${reason}: it is already in the order. This lookup is the only job of the visited grid. Turn ${NAMES[dir]}, to (${nr}, ${nc}).`
              : `${reason[0].toUpperCase()}${reason.slice(1)}, so turn ${NAMES[dir]}. Next: (${nr}, ${nc}).`,
        );
      } else {
        nr = r + DR[dir];
        nc = c + DC[dir];
        vars.set('dir', heading(dir));
      }
    }
    r = nr;
    c = nc;
  }

  grid.pointer('walker', null);
  vars.mark('extra booleans', 'bad');
  yield v.frame(
    25,
    `The loop ran exactly ${total} steps, one per cell, so it stops before the walker moves again. The order is right, but it took ${total} extra booleans to learn where to turn. Four boundaries, top, bottom, left and right, know that with four integers.`,
  );
  return order;
};

export default trace;
