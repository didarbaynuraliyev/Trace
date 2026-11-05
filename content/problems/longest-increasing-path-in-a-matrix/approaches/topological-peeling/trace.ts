import type { TraceFn } from '@viz';

const FRAME_BUDGET = 1500;
const CELL_BUDGET = 40_000_000;
const frameBudget = (cells: number) => Math.max(200, Math.min(FRAME_BUDGET, Math.floor(CELL_BUDGET / Math.max(1, cells))));

const DIRECTIONS: [number, number][] = [
  [1, 0],
  [-1, 0],
  [0, 1],
  [0, -1],
];

const at = (r: number, c: number) => `(${r}, ${c})`;
const labels = (k: number) => Array.from({ length: k }, (_, i) => String(i));

const trace: TraceFn<{ matrix: number[][] }> = function* ({ matrix }, v) {
  const rows = matrix.length;
  const cols = matrix[0].length;
  const grid = v.grid('matrix', matrix, { rowLabels: labels(rows), colLabels: labels(cols) });
  const largerGrid = v.grid(
    'larger  (larger neighbours not peeled yet)',
    matrix.map((row) => row.map(() => '')),
    { rowLabels: labels(rows), colLabels: labels(cols) },
  );
  const layerGrid = v.grid(
    'layer  (the layer that peeled the cell)',
    matrix.map((row) => row.map(() => '')),
    { rowLabels: labels(rows), colLabels: labels(cols) },
  );
  const queue = v.queue('ready  (no larger neighbour left)');
  const vars = v.vars();
  let budget = frameBudget(3 * rows * cols);
  let skipped = false;
  const live = () => {
    if (budget-- > 0) return true;
    if (!skipped) {
      skipped = true;
      while (queue.length > 0) queue.popBack();
    }
    return false;
  };
  const inside = (r: number, c: number) => r >= 0 && c >= 0 && r < rows && c < cols;
  const larger = matrix.map((row) => row.map(() => 0));
  const ready: [number, number][] = [];
  let head = 0;

  vars.set('layers', 0);
  yield v.frame(
    7,
    'Peel the grid like an onion. First count, for every cell, how many side neighbours hold a larger value. A cell with none left is the top of every climb through it.',
  );

  for (let r = 0; r < rows; r++) {
    for (let c = 0; c < cols; c++) {
      const up: string[] = [];
      for (const [dr, dc] of DIRECTIONS) {
        const nr = r + dr;
        const nc = c + dc;
        if (inside(nr, nc) && matrix[nr][nc] > matrix[r][c]) {
          larger[r][c]++;
          up.push(String(matrix[nr][nc]));
        }
      }
      largerGrid.set(r, c, larger[r][c]);
      if (larger[r][c] === 0) {
        ready.push([r, c]);
        if (!skipped) queue.push(at(r, c));
      }
      if (!live()) continue;
      grid.pointer('cell', r, c).mark(r, c, 'active');
      for (const [dr, dc] of DIRECTIONS) {
        const nr = r + dr;
        const nc = c + dc;
        if (inside(nr, nc) && matrix[nr][nc] > matrix[r][c]) grid.mark(nr, nc, 'compare');
      }
      largerGrid.mark(r, c, larger[r][c] === 0 ? 'found' : 'active');
      yield v.frame(
        larger[r][c] === 0 ? 19 : 15,
        larger[r][c] === 0
          ? `${matrix[r][c]} at ${at(r, c)} has no larger neighbour, so no climb can continue from it. It is ready for the first layer.`
          : `${matrix[r][c]} at ${at(r, c)} has ${larger[r][c]} larger neighbour${larger[r][c] === 1 ? '' : 's'} (${up.join(', ')}). It can only be peeled after ${larger[r][c] === 1 ? 'that one is' : 'all of them are'}.`,
      );
    }
  }
  grid.pointer('cell', null);

  let layers = 0;
  let explained = false;
  while (head < ready.length) {
    layers++;
    const size = ready.length - head;
    vars.set('layers', layers);
    if (live()) {
      vars.mark('layers', 'active');
      for (let k = head; k < ready.length; k++) grid.mark(ready[k][0], ready[k][1], 'active');
      yield v.frame(
        25,
        layers === 1
          ? `Layer 1: the ${size} cell${size === 1 ? '' : 's'} in the queue ${size === 1 ? 'is a' : 'are'} peak${size === 1 ? '' : 's'}. A climb that starts there has exactly 1 cell.`
          : size === 1
            ? `Layer ${layers}: every larger neighbour of this cell was peeled in an earlier layer, and at least one in layer ${layers - 1}. So the longest climb from it has ${layers} cells.`
            : `Layer ${layers}: every larger neighbour of these ${size} cells was peeled in an earlier layer, and at least one in layer ${layers - 1}. So the longest climb from each of them has ${layers} cells.`,
      );
    }
    for (let k = size; k > 0; k--) {
      const [r, c] = ready[head++];
      if (!skipped) queue.shift();
      layerGrid.set(r, c, layers);
      largerGrid.keep(r, c, 'done');
      grid.keep(r, c, 'done');
      const freed: string[] = [];
      const lowered: string[] = [];
      for (const [dr, dc] of DIRECTIONS) {
        const nr = r + dr;
        const nc = c + dc;
        if (!inside(nr, nc) || matrix[nr][nc] >= matrix[r][c]) continue;
        larger[nr][nc]--;
        largerGrid.set(nr, nc, larger[nr][nc]);
        if (larger[nr][nc] === 0) {
          ready.push([nr, nc]);
          if (!skipped) queue.push(at(nr, nc));
          freed.push(String(matrix[nr][nc]));
        } else {
          lowered.push(String(matrix[nr][nc]));
        }
      }
      if (!live()) continue;
      grid.pointer('cell', r, c).mark(r, c, 'active');
      layerGrid.mark(r, c, 'active');
      for (const [dr, dc] of DIRECTIONS) {
        const nr = r + dr;
        const nc = c + dc;
        if (inside(nr, nc) && matrix[nr][nc] < matrix[r][c]) {
          grid.mark(nr, nc, larger[nr][nc] === 0 ? 'found' : 'compare');
          largerGrid.mark(nr, nc, larger[nr][nc] === 0 ? 'found' : 'compare');
        }
      }
      let note = `Peel ${matrix[r][c]} at ${at(r, c)} in layer ${layers}.`;
      if (freed.length === 0 && lowered.length === 0) {
        note += ' No smaller neighbour is waiting on it.';
      } else {
        if (lowered.length > 0) note += ` Its smaller neighbour${lowered.length === 1 ? '' : 's'} ${lowered.join(', ')} still wait${lowered.length === 1 ? 's' : ''} on another larger cell.`;
        if (freed.length > 0) {
          note += ` ${freed.join(', ')} now ${freed.length === 1 ? 'has' : 'have'} no larger neighbour left, so ${freed.length === 1 ? 'it joins' : 'they join'} the next layer.`;
          if (!explained) {
            explained = true;
            note += ' A cell is freed only after its last larger neighbour is peeled, so its layer is 1 + the deepest layer above it: the longest climb from it.';
          }
        }
      }
      yield v.frame(freed.length > 0 ? 35 : lowered.length > 0 ? 33 : 27, note);
    }
  }

  grid.pointer('cell', null);
  for (let r = 0; r < rows; r++) {
    for (let c = 0; c < cols; c++) if (layerGrid.get(r, c) === layers) layerGrid.keep(r, c, 'found');
  }
  vars.mark('layers', 'found');
  yield v.frame(
    41,
    `${skipped ? 'The animation skipped some steps. ' : ''}The queue is empty after ${layers} layer${layers === 1 ? '' : 's'}, so the longest increasing path has ${layers} cell${layers === 1 ? '' : 's'}. Every cell went through the queue exactly once, and nothing recursed.`,
  );
  return layers;
};

export default trace;
