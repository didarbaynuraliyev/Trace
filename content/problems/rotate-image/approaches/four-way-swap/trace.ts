import type { TraceFn } from '@viz';

type Cell = [number, number];

const indices = (n: number) => Array.from({ length: n }, (_, i) => String(i));
const at = ([r, c]: Cell) => `(${r}, ${c})`;

const trace: TraceFn<{ matrix: number[][] }> = function* ({ matrix }, v) {
  const n = matrix.length;
  const labels = indices(n);
  const grid = v.grid('matrix', matrix, { rowLabels: labels, colLabels: labels });
  const vars = v.vars();
  let writes = 0;
  vars.set('n', n).set('writes', writes);
  const centre = n % 2 === 1 && n > 1;
  if (centre) grid.keep((n - 1) / 2, (n - 1) / 2, 'muted');
  yield v.frame(
    3,
    n === 1
      ? 'A 1 × 1 picture looks the same after a quarter turn, so there is nothing to move.'
      : `A clockwise turn sends (r, c) to (c, ${n - 1} − r). Follow one value and it comes home after four moves, so the cells fall into cycles of four, one on each side of a ring. Each cycle rotates with a single temp.${centre ? ' The faded centre is its own image and never moves.' : ''}`,
  );

  let cycles = 0;
  for (let layer = 0; layer < Math.floor(n / 2); layer++) {
    const last = n - 1 - layer;
    vars.set('layer', layer).set('last', last);
    for (let k = layer; k <= last; k++) {
      grid.mark(layer, k, 'active').mark(last, k, 'active').mark(k, layer, 'active').mark(k, last, 'active');
    }
    const starts = last - layer;
    yield v.frame(
      5,
      layer === 0
        ? starts === 1
          ? `Layer 0 is the whole ${n} × ${n} ring. Its top-left cell (0, 0) starts the only cycle; the corner (0, ${last}) moves as part of it.`
          : `Layer 0 is the outer ring, rows and columns 0 to ${last}. Each of the ${starts} top-edge cells (0, 0) to (0, ${last - 1}) starts one cycle. The corner (0, ${last}) moves as part of the first cycle.`
        : `Layer ${layer} is the next ring in, from (${layer}, ${layer}) to (${last}, ${last}): ${starts} cycle${starts === 1 ? '' : 's'}.`,
    );

    for (let i = layer; i < last; i++) {
      const mirror = n - 1 - i;
      const top: Cell = [layer, i];
      const right: Cell = [i, last];
      const bottom: Cell = [last, mirror];
      const left: Cell = [mirror, layer];
      const detail = cycles === 0;
      const get = ([r, c]: Cell) => matrix[r][c];
      const put = ([r, c]: Cell, value: number) => {
        matrix[r][c] = value;
        writes++;
        grid.set(r, c, value).pointer('write', r, c).mark(r, c, 'found');
        vars.set('writes', writes);
      };
      vars.set('i', i).set('mirror', mirror);

      const temp = get(top);
      vars.set('temp', temp).mark('temp', 'active');
      grid.pointer('write', null).mark(...top, 'active').mark(...right, 'compare').mark(...bottom, 'compare').mark(...left, 'compare');
      yield v.frame(
        8,
        detail
          ? `One cycle: top ${at(top)} = ${temp}, right ${at(right)} = ${get(right)}, bottom ${at(bottom)} = ${get(bottom)}, left ${at(left)} = ${get(left)}. Each value moves one side clockwise. The top cell gets written first, so save its ${temp} in temp.`
          : `Cycle ${at(top)}, ${at(right)}, ${at(bottom)}, ${at(left)}: temp = ${temp}`,
      );

      const fromLeft = get(left);
      put(top, fromLeft);
      grid.mark(...left, 'compare');
      yield v.frame(9, detail ? `The left value ${fromLeft} moves up into the top cell ${at(top)}. Now the left cell is free.` : `top ← left: ${fromLeft}`);

      const fromBottom = get(bottom);
      put(left, fromBottom);
      grid.mark(...bottom, 'compare');
      yield v.frame(10, detail ? `The bottom value ${fromBottom} moves into the free left cell ${at(left)}.` : `left ← bottom: ${fromBottom}`);

      const fromRight = get(right);
      put(bottom, fromRight);
      grid.mark(...right, 'compare');
      yield v.frame(11, detail ? `The right value ${fromRight} moves down into the bottom cell ${at(bottom)}.` : `bottom ← right: ${fromRight}`);

      put(right, temp);
      vars.mark('temp', 'compare');
      for (const cell of [top, right, bottom, left]) grid.keep(...cell, 'done');
      yield v.frame(
        12,
        detail
          ? `The saved ${temp} lands in the right cell ${at(right)}. Four values moved with four writes, and each is already in its final place.`
          : `right ← temp: ${temp}. These four cells are final.`,
      );
      cycles++;
    }
  }

  grid.pointer('write', null);
  const flips = n * (n - 1) + 2 * n * Math.floor(n / 2);
  vars.mark('writes', 'found');
  yield v.frame(
    15,
    n === 1
      ? 'Done without a single write.'
      : `${cycles === 1 ? 'The only cycle is' : `All ${cycles} cycles are`} done and the picture is turned. Every moved cell was written exactly once: ${writes} writes. Transposing and then reversing each row takes ${flips} writes for the same turn, but its two steps use simpler indices.`,
  );
  return matrix;
};

export default trace;
