import type { TraceFn } from '@viz';

const FRAME_BUDGET = 1500;

const trace: TraceFn<{ amount: number; coins: number[] }> = function* ({ amount, coins }, v) {
  const coinRow = v.array('coins', coins);
  const ways = new Array<number>(amount + 1).fill(0);
  const row = v.array('ways[a]  (combinations that pay a with the coins allowed so far)', ways);
  const vars = v.vars();
  let budget = FRAME_BUDGET;
  const live = () => budget-- > 0;

  yield v.frame(
    3,
    `One count per amount from 0 to ${amount}. This single row plays the part of every row of the 2-D table, one coin value after another.`,
  );
  ways[0] = 1;
  row.set(0, 1).mark(0, 'active');
  yield v.frame(4, 'With no coins allowed yet, only the empty combination exists. It pays 0, so ways[0] = 1 and every other amount has 0 ways.');

  let labelled = false;
  let explained = false;
  for (let k = 0; k < coins.length; k++) {
    const coin = coins[k];
    if (live()) {
      coinRow.pointer('coin', k).mark(k, 'active');
      if (k > 0) coinRow.keep(k - 1, 'done');
      vars.set('coin', coin).set('a', '');
      yield v.frame(
        5,
        coin > amount
          ? `Allow coin ${coin}. It is larger than ${amount}, so the inner loop never runs and the row stays as it is.`
          : `Allow coin ${coin}. Right now ways[a] counts the combinations without it.${coin > 1 ? ` Amounts below ${coin} can't use it and keep their counts.` : ''} Sweep a upward from ${coin}.`,
      );
    }
    for (let a = coin; a <= amount; a++) {
      const before = ways[a];
      const use = ways[a - coin];
      ways[a] = (before + use) | 0;
      row.set(a, ways[a]);
      if (!live()) continue;
      row.pointer('a', a).mark(a, 'active').mark(a - coin, 'compare');
      vars.set('a', a);
      const insight: boolean = !labelled && k > 0 && before > 0 && use > 0;
      labelled ||= insight;
      const note =
        explained && !insight
          ? `ways[${a}] = ${before} (no ${coin}) + ways[${a - coin}] = ${use} (one more ${coin}) = ${ways[a]}.`
          : `ways[${a}] still holds ${before}: the combinations of ${a} with no ${coin} at all. ways[${a - coin}] = ${use} already counts the ways to pay ${a - coin} with ${coin} allowed, and one more ${coin} on each of them pays ${a}. The two groups never overlap: ${before} + ${use} = ${ways[a]}.`;
      explained = true;
      yield v.frame(7, note, insight ? 'insight' : undefined);
    }
    row.pointer('a', null);
  }

  const answer = ways[amount];
  coinRow.pointer('coin', null);
  if (coins.length > 0) coinRow.keep(coins.length - 1, 'done');
  row.pointer('a', null).keep(amount, answer === 0 ? 'bad' : 'found');
  yield v.frame(
    10,
    `${budget < 0 ? 'The animation skipped the later updates. ' : ''}${answer === 0 ? `With every coin allowed, ${amount} still can't be paid: 0 combinations.` : answer === 1 ? `With every coin allowed, ${amount} can be paid in exactly 1 combination.` : `With every coin allowed, ${amount} can be paid in ${answer} different combinations.`} The row kept ${amount + 1} count${amount === 0 ? '' : 's'}; the full table would keep ${(coins.length + 1) * (amount + 1)}.`,
  );
  return answer;
};

export default trace;
