import type { GridHandle, TraceFn } from '@viz';

const plural = (x: number, word: string) => `${x} ${word}${x === 1 ? '' : 's'}`;

function draw(board: GridHandle, m: number, n: number, letters: string[]) {
  for (let r = 0; r < m; r++) {
    for (let c = 0; c < n; c++) board.set(r, c, '').keep(r, c, null);
  }
  let r = 0;
  let c = 0;
  for (const move of letters) {
    board.set(r, c, move === 'R' ? '→' : '↓').keep(r, c, 'found');
    if (move === 'R') c++;
    else r++;
  }
  board.keep(r, c, 'found');
}

const trace: TraceFn<{ m: number; n: number }> = function* ({ m, n }, v) {
  const moves = m + n - 2;
  const k = Math.min(m, n) - 1;
  const blank = Array.from({ length: m }, () => Array.from({ length: n }, () => ''));
  const board = v.grid('board  (one route, drawn as its moves)', blank, {
    rowLabels: Array.from({ length: m }, (_, r) => `r${r}`),
    colLabels: Array.from({ length: n }, (_, c) => `c${c}`),
  });
  const first = [...'R'.repeat(n - 1), ...'D'.repeat(m - 1)];
  const route = v.array('route  (one slot per move: R = right, D = down)', first, { style: 'chars' });
  const vars = v.vars();
  board.pointer('start', 0, 0).pointer('goal', m - 1, n - 1);
  draw(board, m, n, first);
  vars.set('moves', moves);
  yield v.frame(
    3,
    moves === 0
      ? 'The robot already stands on the goal: zero moves, and exactly one route, standing still.'
      : `Every route makes exactly m − 1 = ${m - 1} moves down and n − 1 = ${n - 1} moves right, ${moves} moves in all. Here is one: ${first.join(' ')}.`,
  );

  let shown = first;
  if (m > 1 && n > 1) {
    const second: string[] = [];
    let downs = m - 1;
    let rights = n - 1;
    while (downs > 0 || rights > 0) {
      const down = downs > 0 && (rights === 0 || second.length % 2 === 0);
      second.push(down ? 'D' : 'R');
      if (down) downs--;
      else rights--;
    }
    shown = second;
    route.setAll(second);
    draw(board, m, n, second);
    yield v.frame(3, `Another route uses the same ${moves} moves in a different order: ${second.join(' ')}. Only the order of the letters changed.`);
  }

  const downSlots = shown.flatMap((move, i) => (move === 'D' ? [i] : []));
  if (downSlots.length > 0) route.mark(downSlots, 'active');
  yield v.frame(
    3,
    moves === 0
      ? 'No moves means one empty route: C(0, 0) = 1.'
      : m > 1 && n > 1
        ? `So a route is decided by which ${m - 1} of the ${moves} slots hold a D: the rest are R. Every choice of slots is a different valid route, so the answer is the number of ways to choose them, C(${moves}, ${m - 1}).`
        : `Only one kind of move exists, so the ${moves} slots can be filled in exactly one way: C(${moves}, 0) = 1.`,
    'insight',
  );

  vars.set('k', k);
  yield v.frame(
    4,
    m === n
      ? `Choosing the D slots or the R slots is the same choice here: k = ${k}, so the loop ${k === 0 ? 'never runs' : `runs ${plural(k, 'time')}`}.`
      : `C(${moves}, ${m - 1}) = C(${moves}, ${n - 1}): choosing the D slots is the same as choosing the R slots. Take the smaller count, k = ${k}, so the loop ${k === 0 ? 'never runs' : `runs only ${plural(k, 'time')}`}.`,
  );

  let paths = BigInt(1);
  vars.set('paths', 1);
  yield v.frame(
    5,
    `paths = 1 = C(${moves - k}, 0). It is a long because each step multiplies before it divides, and that product can reach k times the answer: up to about 2.8·10¹⁰ under these constraints, past the int range.`,
  );

  for (let i = 1; i <= k; i++) {
    const factor = moves - k + i;
    const before = paths;
    paths = BigInt.asIntN(64, BigInt.asIntN(64, paths * BigInt(factor)) / BigInt(i));
    vars.set('i', i).set('paths', Number(paths)).mark('paths', 'active');
    yield v.frame(
      7,
      `paths × ${factor} / ${i} = ${before} × ${factor} / ${i} = ${paths}, which is C(${factor}, ${i}).${i === 1 ? ` C(a, i) = C(a − 1, i − 1) · a / i is a whole number, so dividing right after multiplying never leaves a remainder.` : ''}`,
    );
  }

  const answer = Number(BigInt.asIntN(32, paths));
  vars.mark('paths', 'found');
  yield v.frame(
    9,
    `C(${moves}, ${k}) = ${plural(answer, 'route')}, from ${k === 0 ? 'no multiplication' : plural(k, 'multiplication')} and no table at all. The answer is at most 2·10⁹, so the cast back to int is safe.`,
  );
  return answer;
};

export default trace;
