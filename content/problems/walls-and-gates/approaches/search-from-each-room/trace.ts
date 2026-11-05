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
  const queue = v.queue('queue  (cell = steps from the start room)');
  const vars = v.vars();
  for (let r = 0; r < rows; r++) {
    for (let c = 0; c < cols; c++) if (rooms[r][c] === -1) board.keep(r, c, 'muted');
  }
  let budget = FRAME_BUDGET;
  const live = () => budget-- > 0;
  let explored = 0;
  let repeated = 0;
  vars.set('cells explored', 0).set('explored again', 0);
  yield v.frame(
    6,
    'Walls are faded. This version answers one room at a time: from each empty room, search outward until the first gate turns up.',
  );

  const searchedBefore = new Set<number>();
  let searches = 0;
  let explainedRepeat = false;
  for (let r = 0; r < rows; r++) {
    for (let c = 0; c < cols; c++) {
      if (rooms[r][c] !== EMPTY) continue;
      searches++;
      const seen = new Set<number>([r * cols + c]);
      const pending: [number, number, number][] = [[r, c, 0]];
      const visited: [number, number][] = [];
      queue.push(`${at(r, c)}=0`);
      board.pointer('start', r, c);
      if (live()) {
        board.mark(r, c, 'active');
        yield v.frame(
          21,
          searches === 1
            ? `${at(r, c)} is an empty room. Start a search from it with a brand-new seen set, and stop at the first gate.`
            : `${at(r, c)} is empty: start another search from scratch. Nothing the earlier searches learned carries over.`,
        );
      }

      let answer = EMPTY;
      let againHere = 0;
      while (pending.length > 0) {
        const [cr, cc, dist] = pending.shift()!;
        queue.shift();
        explored++;
        visited.push([cr, cc]);
        const again = searchedBefore.has(cr * cols + cc);
        if (again) {
          repeated++;
          againHere++;
        }
        const added: [number, number][] = [];
        let gate: [number, number] | null = null;
        for (const [dr, dc] of DIRECTIONS) {
          const nr = cr + dr;
          const nc = cc + dc;
          if (nr < 0 || nr >= rows || nc < 0 || nc >= cols || rooms[nr][nc] === -1 || seen.has(nr * cols + nc)) continue;
          seen.add(nr * cols + nc);
          if (rooms[nr][nc] === 0) {
            gate = [nr, nc];
            break;
          }
          pending.push([nr, nc, dist + 1]);
          queue.push(`${at(nr, nc)}=${dist + 1}`);
          added.push([nr, nc]);
        }
        board.pointer('cell', cr, cc).keep(cr, cc, again ? 'bad' : 'done');
        vars.set('cells explored', explored).set('explored again', repeated);
        if (gate) answer = dist + 1;
        if (!live()) {
          if (gate) break;
          continue;
        }
        board.mark(cr, cc, 'active');
        for (const [a, b] of added) board.mark(a, b, 'compare');
        vars.mark('cells explored', 'active');
        if (again) vars.mark('explored again', 'bad');

        if (gate) {
          board.mark(gate[0], gate[1], 'found');
          yield v.frame(
            29,
            dist === 0
              ? `${at(cr, cc)} itself sits next to the gate ${at(gate[0], gate[1])}, so the answer is 1.`
              : `${at(cr, cc)} is ${steps(dist)} from ${at(r, c)}, and its neighbour ${at(gate[0], gate[1])} is a gate. Breadth-first order means no gate is closer, so the answer is ${answer}.`,
          );
          break;
        }
        const taken = dist === 0 ? `Take the start room ${at(cr, cc)}.` : `Take ${at(cr, cc)}, ${steps(dist)} from ${at(r, c)}.`;
        let note =
          added.length > 0
            ? `${taken} No gate next to it, so queue ${added.map(([a, b]) => at(a, b)).join(', ')} at ${dist + 1}.`
            : `${taken} No gate next to it and nothing new to queue.`;
        if (again && !explainedRepeat) {
          explainedRepeat = true;
          note += ` It turns red: an earlier room's search already walked through ${at(cr, cc)}, and this search walks it again.`;
        }
        yield v.frame(23, note);
      }

      board.pointer('cell', null);
      if (answer === EMPTY && live()) {
        yield v.frame(35, `The queue ran dry without meeting a gate, so no gate can reach ${at(r, c)}: return 2147483647.`);
      }
      rooms[r][c] = answer;
      board.set(r, c, show(answer));
      if (live()) {
        board.mark(r, c, answer === EMPTY ? 'bad' : 'found');
        yield v.frame(
          9,
          answer === EMPTY
            ? `${at(r, c)} keeps ∞. That search still explored ${visited.length} cell${visited.length === 1 ? '' : 's'}.`
            : `${at(r, c)} = ${answer}. This search explored ${visited.length} cell${visited.length === 1 ? '' : 's'}${againHere > 0 ? `, ${againHere} of them (red) already explored by an earlier search` : ''}.`,
        );
      }

      for (const [a, b] of visited) {
        searchedBefore.add(a * cols + b);
        board.keep(a, b, null);
      }
      while (queue.length > 0) queue.shift();
      board.pointer('start', null);
    }
  }

  vars.mark('cells explored', 'active').mark('explored again', 'bad');
  yield v.frame(
    13,
    `${budget < 0 ? 'The animation skipped the later searches, which repeat the same pattern. ' : ''}Every room has its distance, after ${explored} cell visit${explored === 1 ? '' : 's'} on a ${rows} × ${cols} grid, ${repeated} of them repeats. The multi-source BFS visits each cell once; with 10⁶ cells and far-away gates this version needs about 4·10¹¹ visits.`,
  );
  return rooms;
};

export default trace;
