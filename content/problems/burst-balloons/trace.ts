import type { TraceFn } from '@viz';

const LIMIT = 1500;

const trace: TraceFn<{ nums: number[] }> = function* ({ nums }, v) {
  const n = nums.length;
  const vals = [1, ...nums, 1];
  const arr = v.array('vals  (nums with a wall of 1 on each side)', vals);
  const vars = v.vars();
  const labels = Array.from({ length: n }, (_, i) => String(i + 1));
  const grid = v.grid(
    'best[left][right]  (rows: left, columns: right)',
    Array.from({ length: n }, () => new Array<string | number>(n).fill('')),
    { rowLabels: labels, colLabels: labels },
  );
  for (let r = 0; r < n; r++) {
    for (let c = 0; c < r; c++) grid.keep(r, c, 'muted');
  }
  const best: number[][] = Array.from({ length: n + 2 }, () => new Array<number>(n + 2).fill(0));
  const choice: number[][] = Array.from({ length: n + 2 }, () => new Array<number>(n + 2).fill(0));
  let frames = 0;
  const frame = (line: number, note: string, label?: string) => {
    frames++;
    return v.frame(line, note, label);
  };

  arr.mark([0, n + 1], 'active');
  yield frame(8, 'Copy nums between two walls of 1. The walls never burst, and they stand in for "no balloon on that side".');
  yield frame(
    10,
    'best[left][right] = most coins from bursting exactly balloons left..right while vals[left − 1] and vals[right + 1] are still standing. Solve short ranges first.',
  );

  let labelled = false;
  for (let len = 1; len <= n; len++) {
    vars.set('len', len);
    if (frames < LIMIT) {
      yield frame(
        11,
        len === 1
          ? 'Ranges of one balloon: it is the only one to burst, so it pays its value times the two outside neighbours.'
          : `Ranges of ${len} balloons. Every shorter range is already solved, and only shorter ranges are needed.`,
      );
    }
    for (let left = 1; left + len - 1 <= n; left++) {
      const right = left + len - 1;
      choice[left][right] = left;
      for (let last = left; last <= right; last++) {
        const a = vals[left - 1];
        const x = vals[last];
        const b = vals[right + 1];
        const outside = a * x * b;
        const lhs = best[left][last - 1];
        const rhs = best[last + 1][right];
        const coins = outside + lhs + rhs;
        const before = best[left][right];
        if (coins > before) {
          best[left][right] = coins;
          choice[left][right] = last;
        }
        grid.set(left - 1, right - 1, best[left][right]);
        if (frames >= LIMIT) continue;

        vars.set('left', left).set('right', right).set('last', last).set('coins', coins);
        arr.range(left, right).pointer('last', last).mark(last, 'active').mark([left - 1, right + 1], 'compare');
        grid.mark(left - 1, right - 1, 'active');
        if (last > left) grid.mark(left - 1, last - 2, 'compare');
        if (last < right) grid.mark(last, right - 1, 'compare');
        const done = last === right;
        if (done) grid.keep(left - 1, right - 1, 'done');
        const final = done && len > 1 ? ` All ${len} choices tried, so best[${left}][${right}] = ${best[left][right]} is final.` : '';

        if (len === 1) {
          yield frame(
            17,
            `Balloon ${last} (${x}) alone in its range: it bursts between ${a} and ${b}, paying ${a}·${x}·${b} = ${outside}. best[${left}][${right}] = ${best[left][right]}.`,
          );
          continue;
        }
        const leftPart = last > left ? `best[${left}][${last - 1}] = ${lhs}` : 'nothing';
        const rightPart = last < right ? `best[${last + 1}][${right}] = ${rhs}` : 'nothing';
        const insight: boolean = !labelled;
        labelled = true;
        const pays = insight
          ? 'everything else in the range is gone before it, so it sits between the two outside balloons and pays'
          : 'it pays';
        const why = insight ? ' Its left and right parts never touched each other, so each is an already-solved range.' : '';
        yield frame(
          17,
          `Burst ${x} (#${last}) last in [${left}..${right}]: ${pays} ${a}·${x}·${b} = ${outside}.${why} Plus left part ${leftPart}, right part ${rightPart}: ${coins}. best = max(${before}, ${coins}) = ${best[left][right]}.${final}`,
          insight ? 'insight' : undefined,
        );
      }
    }
  }

  const order = (lo: number, hi: number): number[] => {
    if (lo > hi) return [];
    const k = choice[lo][hi];
    return [...order(lo, k - 1), ...order(k + 1, hi), k];
  };
  arr.range(null).pointer('last', null);
  grid.keep(0, n - 1, 'found');
  const skipped = frames >= LIMIT ? 'The animation skipped the later ranges. ' : '';
  const plan = n <= 8 ? ` One best order: burst ${order(1, n).map((k) => vals[k]).join(', then ')}.` : '';
  yield v.frame(21, `${skipped}The whole row is range [1..${n}], so the answer is best[1][${n}] = ${best[1][n]}.${plan}`);
  return best[1][n];
};

export default trace;
