import type { Frame, TraceFn } from '@viz';

const LIMIT = 1500;

const trace: TraceFn<{ coins: number[]; amount: number }> = function* ({ coins, amount }, v) {
  const INF = amount + 1;
  const best = new Array<number>(amount + 1).fill(INF);
  best[0] = 0;
  const show = (x: number) => (x > amount ? '∞' : x);
  const largest = Math.max(...coins);
  const coinRow = v.array('coins', coins);
  const dp = v.array('dp[a]  (fewest coins that pay exactly a)', best.map(show));
  const vars = v.vars();
  let shown = 0;
  let labelled = false;
  const step = function* (line: number, note: string, label?: string): Generator<Frame, void, void> {
    if (shown >= LIMIT) return;
    shown++;
    yield v.frame(line, note, label);
  };

  dp.keep(0, 'done').mark(0, 'active');
  yield* step(5, `dp[0] = 0: paying nothing takes no coins. Every other amount starts at ∞ (stored as amount + 1 = ${INF}), meaning "not payable yet".`);

  for (let a = 1; a <= amount; a++) {
    dp.pointer('a', a).mark(a, 'active');
    coinRow.pointer('coin', null);
    vars.set('a', a);
    yield* step(
      6,
      a === 1
        ? 'To pay 1, some coin has to be the last one. Try each coin as the last coin and keep the cheapest result.'
        : `Pay ${a}: try each coin as the last one and keep the cheapest.`,
    );

    for (let k = 0; k < coins.length; k++) {
      const coin = coins[k];
      coinRow.pointer('coin', k).mark(k, 'active');
      dp.mark(a, 'active');
      vars.set('coin', coin);
      if (coin > a) {
        coinRow.mark(k, 'muted');
        yield* step(8, `Coin ${coin} is larger than ${a}, so it can't be the last coin here.`);
        continue;
      }
      const rest = a - coin;
      dp.pointer('a − coin', rest).mark(rest, 'compare');
      if (best[rest] >= INF) {
        yield* step(8, `With a ${coin} last, the remaining ${rest} must be paid first, but dp[${rest}] = ∞: it can't be paid, so this route is dead.`);
      } else if (best[rest] + 1 < best[a]) {
        const old = best[a];
        best[a] = best[rest] + 1;
        dp.set(a, best[a]).mark(a, 'found');
        const insight: boolean = !labelled && old < INF;
        labelled ||= insight;
        yield* step(
          9,
          old < INF
            ? `dp[${rest}] + 1 = ${best[a]} beats the ${old} coins found so far, so a ${coin} as the last coin is better: dp[${a}] = ${best[a]}.`
            : `dp[${rest}] + 1 = ${best[a]}: pay ${rest} the best way, then add one ${coin}. That's the first way to pay ${a}.`,
          insight ? 'insight' : undefined,
        );
      } else {
        const greedy = coin === largest && best[rest] + 1 > best[a]
          ? ` Grabbing the largest coin, as greedy would, costs more here.`
          : '';
        yield* step(8, `dp[${rest}] + 1 = ${best[rest] + 1}, which doesn't beat the ${best[a]} coins already found for ${a}.${greedy}`);
      }
      dp.pointer('a − coin', null);
    }
    dp.pointer('a − coin', null).keep(a, best[a] >= INF ? 'bad' : 'done');
  }

  if (shown >= LIMIT) v.frame(null, '');
  coinRow.pointer('coin', null);
  dp.pointer('a', amount).mark(amount, best[amount] >= INF ? 'bad' : 'found');
  const answer = best[amount] > amount ? -1 : best[amount];
  vars.set('answer', answer);
  yield v.frame(
    13,
    answer === -1
      ? `dp[${amount}] is still ∞: no mix of coins adds up to ${amount}, so return -1.`
      : amount === 0
        ? 'The amount is 0, so the answer is 0 coins.'
        : `dp[${amount}] = ${answer}: the fewest coins that pay exactly ${amount}.`,
  );
  return answer;
};

export default trace;
