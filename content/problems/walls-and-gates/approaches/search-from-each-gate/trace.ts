import type { TraceFn } from '@viz';

const EMPTY = 2147483647;
const DIRECTIONS = [
  [1, 0],
  [-1, 0],
  [0, 1],
  [0, -1],
];
const FRAME_BUDGET = 1500;
const at = (r: number, c: number) => `(${r},${c})`;
const indices = (n: number) => Array.from({ length: n }, (_, i) => String(i));
const show = (value: number) => (value === EMPTY ? '∞' : value);
const steps = (n: number) => `${n} step${n === 1 ? '' : 's'}`;

const trace: TraceFn<{ rooms: number[][] }> = function* ({ rooms }, v) {
  const rows = rooms.length;
  const cols = rooms[0].length;
  const board = v.grid('rooms  (∞ = 2147483647, an empty room)', rooms.map((row) => row.map(show)), {
    rowLabels: indices(rows),
    colLabels: indices(cols),
  });
  const queue = v.queue('queue  (this gate only)');
  const vars = v.vars();
  for (let r = 0; r < rows; r++) {
    for (let c = 0; c < cols; c++) if (rooms[r][c] === -1) board.keep(r, c, 'muted');
  }
  let budget = FRAME_BUDGET;
  const live = () => budget-- > 0;
  let updates = 0;
  let overwritten = 0;
  vars.set('room updates', 0).set('overwritten', 0);
  yield v.frame(
    5,
    'Walls are faded. Handle the gates one at a time: spread out from each gate alone, and write a distance into a room only if it beats what the room already holds.',
  );

  let gates = 0;
  let explainedSkip = false;
  let explainedOverwrite = false;
  for (let gr = 0; gr < rows; gr++) {
    for (let gc = 0; gc < cols; gc++) {
      if (rooms[gr][gc] !== 0) continue;
      gates++;
      const pending: [number, number][] = [[gr, gc]];
      const changed: [number, number][] = [];
      let overwrittenHere = 0;
      queue.push(at(gr, gc));
      board.pointer('gate', gr, gc).keep(gr, gc, 'compare');
      if (live()) {
        board.mark(gr, gc, 'active');
        yield v.frame(
          8,
          gates === 1
            ? `${at(gr, gc)} is the first gate. Its search starts with every room at ∞, so it fills every room it can reach.`
            : `${at(gr, gc)} is gate number ${gates}. Run a whole new search from it. Rooms already hold distances from earlier gates, but any of them might still be closer to this one.`,
        );
      }

      while (pending.length > 0) {
        const [r, c] = pending.shift()!;
        queue.shift();
        const next = rooms[r][c] + 1;
        const around = DIRECTIONS.map(([dr, dc]) => [r + dr, c + dc]).filter(
          ([nr, nc]) => nr >= 0 && nr < rows && nc >= 0 && nc < cols,
        );
        const better = around.filter(([nr, nc]) => rooms[nr][nc] > next);
        board.pointer('cell', r, c);
        if (live()) {
          const blocked = around.find(([nr, nc]) => rooms[nr][nc] > 0 && rooms[nr][nc] <= next);
          board.mark(r, c, 'active');
          let note =
            better.length > 0
              ? `Take ${at(r, c)}, ${steps(rooms[r][c])} from this gate. A neighbour reached through it is ${steps(next)} away.`
              : `Take ${at(r, c)}. No neighbour holds more than ${next}, so this gate improves nothing around it.`;
          if (blocked && !explainedSkip) {
            explainedSkip = true;
            board.mark(blocked[0], blocked[1], 'compare');
            note += ` ${at(blocked[0], blocked[1])} already holds ${rooms[blocked[0]][blocked[1]]} ≤ ${next}, so the search stops there: this gate can't beat it.`;
          }
          yield v.frame(19, note);
        }

        for (const [nr, nc] of better) {
          const old = rooms[nr][nc];
          rooms[nr][nc] = next;
          pending.push([nr, nc]);
          queue.push(at(nr, nc));
          changed.push([nr, nc]);
          updates++;
          board.set(nr, nc, next).keep(nr, nc, old === EMPTY ? 'done' : 'bad');
          vars.set('room updates', updates);
          if (old !== EMPTY) {
            overwritten++;
            overwrittenHere++;
            vars.set('overwritten', overwritten);
          }
          if (!live()) continue;
          vars.mark('room updates', 'active');
          board.mark(r, c, 'active');
          if (old === EMPTY) {
            board.mark(nr, nc, 'found');
            yield v.frame(24, `${at(nr, nc)} was ∞: write ${next} and queue it`);
          } else {
            vars.mark('overwritten', 'bad');
            const first: boolean = !explainedOverwrite;
            explainedOverwrite = true;
            yield v.frame(
              24,
              first
                ? `${at(nr, nc)} held ${old} from an earlier gate, but this gate is only ${steps(next)} away. Overwrite it and queue it again: the earlier gate's work on this room was wasted, and so is the work it did beyond it.`
                : `${at(nr, nc)} drops from ${old} to ${next}: one more room an earlier gate filled for nothing`,
            );
          }
        }
      }

      board.pointer('cell', null).pointer('gate', null);
      if (live()) {
        yield v.frame(
          8,
          changed.length === 0
            ? `Gate ${at(gr, gc)} is done and changed no room.`
            : `Gate ${at(gr, gc)} is done. It wrote ${changed.length} room${changed.length === 1 ? '' : 's'}${overwrittenHere > 0 ? `, and ${overwrittenHere} of them (red) overwrote an earlier gate’s value` : ''}.`,
        );
      }
      for (const [a, b] of changed) board.keep(a, b, null);
    }
  }

  vars.mark('room updates', 'active').mark('overwritten', 'bad');
  yield v.frame(
    12,
    `${budget < 0 ? 'The animation skipped the later gates, which repeat the same pattern. ' : ''}Every gate has had its turn, so every value is now final: ${updates} room writes, ${overwritten} of them overwrites. The multi-source BFS writes each room once. With a gate in every row of a 1000 × 1000 grid, this version makes about 5·10⁸ writes.`,
  );
  return rooms;
};

export default trace;
