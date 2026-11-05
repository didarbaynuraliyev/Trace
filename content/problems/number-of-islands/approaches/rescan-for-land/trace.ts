import type { Frame, TraceFn, Viz } from '@viz';

const DIRECTIONS = [
  [1, 0],
  [-1, 0],
  [0, 1],
  [0, -1],
];
const LIMIT = 1500;
const at = (r: number, c: number) => `(${r},${c})`;
const indices = (n: number) => Array.from({ length: n }, (_, i) => String(i));
const listOf = (cells: [number, number][]) => cells.map(([r, c]) => at(r, c)).join(', ');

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

function* run({ grid }: { grid: string[][] }, v: Viz): Generator<Frame, number, void> {
  const rows = grid.length;
  const cols = grid[0].length;
  const board = v.grid('grid', grid, { rowLabels: indices(rows), colLabels: indices(cols) });
  const vars = v.vars();
  const queue = v.queue('queue  (sunk land whose neighbours are not checked yet)');
  for (let r = 0; r < rows; r++) {
    for (let c = 0; c < cols; c++) if (grid[r][c] === '0') board.keep(r, c, 'muted');
  }
  let islands = 0;
  let reads = 0;
  let rereads = 0;
  let readBefore = 0;
  vars.set('islands', 0).set('cells read by findLand', 0).set('read again', 0);
  yield v.frame(
    5,
    "Water is faded. This version doesn't remember where the scan stopped: after each island, findLand starts over from (0,0).",
  );

  function* findLand(call: number): Generator<Frame, [number, number] | null, void> {
    let stop = -1;
    for (let i = 0; i < rows * cols; i++) {
      const [r, c] = [Math.floor(i / cols), i % cols];
      if (grid[r][c] === '1') {
        stop = i;
        break;
      }
    }
    const end = stop < 0 ? rows * cols : stop + 1;
    const again = Math.min(end, readBefore);
    reads += end;
    rereads += again;
    readBefore = Math.max(readBefore, end);
    for (let i = 0; i < again; i++) board.mark(Math.floor(i / cols), i % cols, 'bad');
    vars.set('cells read by findLand', reads).set('read again', rereads).mark('read again', again > 0 ? 'bad' : 'active');
    const lead =
      call === 1
        ? 'findLand reads the cells row by row from (0,0).'
        : `findLand starts over at (0,0). The previous pass already read the ${again} red cell${again === 1 ? '' : 's'}, sunk land included, but nothing told this pass to skip ${again === 1 ? 'it' : 'them'}.`;
    if (stop < 0) {
      board.pointer('scan', null);
      yield v.frame(23, `${lead} It reads on to the last cell, finds no '1' anywhere, and returns null.`);
      return null;
    }
    const [r, c] = [Math.floor(stop / cols), stop % cols];
    board.pointer('scan', r, c).mark(r, c, 'active');
    yield v.frame(19, `${lead} The first '1' is ${at(r, c)}, cell number ${end} of this pass.`);
    return [r, c];
  }

  let call = 1;
  let land = yield* findLand(call);
  while (land !== null) {
    const [r, c] = land;
    islands++;
    vars.set('islands', islands).mark('islands', 'active');
    grid[r][c] = '0';
    board.set(r, c, '0').keep(r, c, 'found').mark(r, c, 'active');
    queue.push(at(r, c));
    yield v.frame(
      9,
      `${at(r, c)} is land, so it starts island ${islands}. sink() sets it to '0' and floods the rest of the island from it.`,
    );

    const cells: [number, number][] = [[r, c]];
    const pending: [number, number][] = [[r, c]];
    while (pending.length > 0) {
      const [cr, cc] = pending.shift()!;
      queue.shift();
      const fresh = DIRECTIONS.map(([dr, dc]): [number, number] => [cr + dr, cc + dc]).filter(
        ([nr, nc]) => nr >= 0 && nr < rows && nc >= 0 && nc < cols && grid[nr][nc] === '1',
      );
      if (fresh.length === 0) continue;
      for (const [nr, nc] of fresh) {
        grid[nr][nc] = '0';
        cells.push([nr, nc]);
        pending.push([nr, nc]);
        queue.push(at(nr, nc));
        board.set(nr, nc, '0').keep(nr, nc, 'found').mark(nr, nc, 'compare');
      }
      board.pointer('cell', cr, cc).mark(cr, cc, 'active');
      yield v.frame(
        36,
        `${listOf(fresh)} ${fresh.length === 1 ? 'shares an edge' : 'share an edge'} with ${at(cr, cc)}: sink ${fresh.length === 1 ? 'it' : 'them'} and queue ${fresh.length === 1 ? 'it' : 'them'}`,
      );
    }
    board.pointer('cell', null);
    for (const [a, b] of cells) board.keep(a, b, 'done');
    yield v.frame(
      10,
      `Island ${islands} is fully sunk (${cells.length} cell${cells.length === 1 ? '' : 's'}). Instead of carrying on from ${at(r, c)}, the loop calls findLand again from the top.`,
    );
    call++;
    land = yield* findLand(call);
  }

  vars.mark('islands', 'found').mark('cells read by findLand', 'bad');
  yield v.frame(
    12,
    `${islands} island${islands === 1 ? '' : 's'}. findLand made ${call} passes and ${reads} cell reads, and ${rereads} of those reads repeated a cell an earlier pass had already read. A single scan that keeps its place reads each of the ${rows * cols} cells once.`,
  );
  return islands;
}

const trace: TraceFn<{ grid: string[][] }> = (input, v) => capped(run(input, v));

export default trace;
