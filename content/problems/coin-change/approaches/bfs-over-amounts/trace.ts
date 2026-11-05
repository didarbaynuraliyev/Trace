import type { TraceFn } from '@viz';

const FRAME_BUDGET = 1500;
const plural = (k: number) => `${k} coin${k === 1 ? '' : 's'}`;
const coinCount = (k: number) => (k === 1 ? '1 coin is' : `${k} coins are`);

const trace: TraceFn<{ coins: number[]; amount: number }> = function* ({ coins, amount }, v) {
  const coinRow = v.array('coins', coins);
  const reached = v.array('seen[a]  (filled in with the coin count that first reached a)', new Array<null>(amount + 1).fill(null));
  const queue = v.queue('queue  (amounts paid so far)');
  const vars = v.vars();
  let budget = FRAME_BUDGET;
  const live = () => budget-- > 0;

  const seen = new Array<boolean>(amount + 1).fill(false);
  const pending: number[] = [];
  let checks = 0;
  seen[0] = true;
  pending.push(0);
  queue.push(0);
  reached.set(0, 0).keep(0, 'done').mark(0, 'active');
  let used = 0;
  vars.set('used', used).set('coin checks', checks);
  yield v.frame(
    6,
    'Paying 0 takes no coins, so start from 0. Each round adds one coin to every amount in the queue, so the round in which an amount is first reached is the fewest coins that pay it.',
  );

  let answer = -1;
  search: while (pending.length > 0) {
    const level = pending.length;
    if (live()) {
      vars.set('used', used).mark('used', 'active');
      yield v.frame(
        9,
        used === 0
          ? 'Round 0: the queue holds just 0.'
          : `Round ${used}: the queue holds every amount payable with ${used} coin${used === 1 ? '' : 's'} and no fewer: ${pending.join(', ')}.`,
      );
    }
    for (let size = level; size > 0; size--) {
      const paid = pending.shift()!;
      queue.shift();
      vars.set('paid', paid);
      if (paid === amount) {
        answer = used;
        if (live()) {
          reached.pointer('paid', paid).mark(paid, 'found');
          vars.mark('used', 'found');
          yield v.frame(12, `paid = ${paid} is the amount itself. It was reached in round ${used}, and no earlier round reached it, so ${coinCount(used)} the fewest.`);
        }
        break search;
      }
      if (live()) {
        reached.pointer('paid', paid).mark(paid, 'active');
        yield v.frame(10, `Take paid = ${paid} (${used} coin${used === 1 ? '' : 's'}) and try one more coin of each value.`);
      }
      for (let k = 0; k < coins.length; k++) {
        const coin = coins[k];
        checks++;
        vars.set('coin checks', checks);
        const fits = coin <= amount - paid;
        const fresh = fits && !seen[paid + coin];
        if (fresh) {
          seen[paid + coin] = true;
          pending.push(paid + coin);
          queue.push(paid + coin);
          reached.set(paid + coin, used + 1).keep(paid + coin, 'done');
        }
        if (!live()) continue;
        coinRow.pointer('coin', k).mark(k, fits ? 'active' : 'muted');
        reached.pointer('paid', paid).mark(paid, 'active');
        if (fresh) {
          reached.mark(paid + coin, 'found');
          queue.mark(queue.length - 1, 'found');
          yield v.frame(17, `${paid} + ${coin} = ${paid + coin} hasn't been reached before, so ${coinCount(used + 1)} the fewest for it. Mark it and queue it.`);
        } else if (fits) {
          reached.mark(paid + coin, 'compare');
          yield v.frame(15, `${paid} + ${coin} = ${paid + coin} is already marked with ${plural(Number(reached.get(paid + coin)))}. Going through ${paid} would take ${plural(used + 1)}, which is no better. Skip it.`);
        } else {
          yield v.frame(15, `${paid} + ${coin} would overshoot ${amount}, so this coin can't be next.`);
        }
      }
      coinRow.pointer('coin', null);
    }
    if (answer !== -1) break;
    used++;
    vars.set('used', used);
  }

  coinRow.pointer('coin', null);
  reached.pointer('paid', null);
  vars.set('coin checks', checks).mark('coin checks', 'active');
  const skipped = budget < 0 ? 'The animation skipped the later steps, but the counters are exact. ' : '';
  if (answer === -1) {
    yield v.frame(
      23,
      `${skipped}The queue ran dry without reaching ${amount}, so no mix of coins pays it: return -1. It took ${checks.toLocaleString('en-US')} coin checks, at most (amount + 1) · ${coins.length} like the table.`,
    );
  } else {
    yield v.frame(
      12,
      `${skipped}Return ${answer}. It took ${checks.toLocaleString('en-US')} coin checks. Each amount is queued at most once, so that is at most (amount + 1) · ${coins.length}, the same bound as the table, though the search can stop early.`,
    );
  }
  return answer;
};

export default trace;
