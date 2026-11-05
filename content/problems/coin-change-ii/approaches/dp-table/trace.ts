import type { TraceFn } from '@viz';

const FRAME_BUDGET = 1500;
const CELL_BUDGET = 5_000_000;

function rowLabel(coins: number[], i: number): string {
  if (i === 0) return '{ }';
  const full = `{${coins.slice(0, i).join(',')}}`;
  return full.length <= 10 ? full : `{…,${coins[i - 1]}}`;
}

const trace: TraceFn<{ amount: number; coins: number[] }> = function* ({ amount, coins }, v) {
  const n = coins.length;
  const arr = v.array('coins', coins);
  const ways: number[][] = Array.from({ length: n + 1 }, () => new Array<number>(amount + 1).fill(0));
  ways[0][0] = 1;
  const cells = ways.map((row, i) => row.map((value): number | string => (i === 0 ? value : '')));
  const grid = v.grid('ways  (rows: coins allowed so far, columns: amount)', cells, {
    rowLabels: Array.from({ length: n + 1 }, (_, i) => rowLabel(coins, i)),
    colLabels: Array.from({ length: amount + 1 }, (_, a) => String(a)),
  });
  grid.mark(0, 0, 'active');
  yield v.frame(
    5,
    'Row { } allows no coins. The empty combination pays 0, so ways[0][0] = 1, and every other amount is impossible: 0.',
  );

  let budget = Math.max(1, Math.min(FRAME_BUDGET, Math.floor(CELL_BUDGET / ((n + 1) * (amount + 1)))));
  const skipped = n * (amount + 2) > budget;
  let labelled = false;
  for (let i = 1; i <= n; i++) {
    const coin = coins[i - 1];
    if (budget > 0) {
      budget--;
      arr.pointer('i', i - 1).mark(i - 1, 'active');
      if (i > 1) arr.keep(i - 2, 'done');
      yield v.frame(
        7,
        `Row ${i} also allows coin ${coin}. Coins are added one value at a time, so every combination is built in one fixed order and counted once.`,
      );
    }
    for (let a = 0; a <= amount; a++) {
      const skip = ways[i - 1][a];
      ways[i][a] = skip;
      if (a >= coin) {
        const use = ways[i][a - coin];
        ways[i][a] = (skip + use) | 0;
        grid.set(i, a, ways[i][a]);
        if (budget > 0) {
          budget--;
          grid.mark(i, a, 'active').mark(i - 1, a, 'compare').mark(i, a - coin, 'compare');
          const insight: boolean = !labelled && i > 1 && skip > 0 && use > 0;
          labelled ||= insight;
          yield v.frame(
            11,
            `Pay ${a} with no ${coin} at all (above, ${skip}), or add one more ${coin} to a way of paying ${a - coin} that may already use ${coin}s (same row, ${coin} to the left, ${use}): ${skip} + ${use} = ${ways[i][a]}.`,
            insight ? 'insight' : undefined,
          );
        }
      } else {
        grid.set(i, a, skip);
        if (budget > 0) {
          budget--;
          grid.mark(i, a, 'active').mark(i - 1, a, 'compare');
          yield v.frame(9, `Coin ${coin} is larger than ${a}, so it can't help: copy the count from the row above, ${skip}.`);
        }
      }
    }
  }

  const answer = ways[n][amount];
  arr.pointer('i', null);
  grid.keep(n, amount, 'found');
  yield v.frame(
    15,
    (skipped ? 'The animation skipped the later cells. ' : '') +
      (answer === 0
        ? `With every coin allowed, ${amount} still has 0 combinations.`
        : answer === 1
          ? `With every coin allowed, ${amount} can be paid in exactly 1 combination.`
          : `With every coin allowed, ${amount} can be paid in ${answer} different combinations.`),
  );
  return answer;
};

export default trace;
