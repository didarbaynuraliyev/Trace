import type { Frame, TraceFn, Viz } from '@viz';

const LIMIT = 1500;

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

function* run({ prices }: { prices: number[] }, v: Viz): Generator<Frame, number, void> {
  const n = prices.length;
  const arr = v.array('prices', prices, { style: 'bars' });
  const vars = v.vars();
  let best = 0;
  let bestBuy = -1;
  let bestSell = -1;
  let pairs = 0;

  vars.set('profit', 0).set('best', 0).set('pairs', 0);
  yield v.frame(3, `Try every buy day and every later sell day (${(n * (n - 1)) / 2} trades in total).`);

  for (let buy = 0; buy < n; buy++) {
    for (let sell = buy + 1; sell < n; sell++) {
      const profit = prices[sell] - prices[buy];
      pairs++;
      arr.pointer('buy', buy).pointer('sell', sell).range(buy, sell);
      vars.set('profit', profit).set('pairs', pairs).mark('pairs', 'active');

      if (profit > best) {
        best = profit;
        bestBuy = buy;
        bestSell = sell;
        for (let i = 0; i < n; i++) arr.keep(i, i === bestBuy || i === bestSell ? 'found' : i < buy ? 'done' : null);
        arr.mark([buy, sell], 'found');
        vars.set('best', best).mark('best', 'found').mark('profit', 'found');
        yield v.frame(6, `Buy day ${buy} (${prices[buy]}), sell day ${sell} (${prices[sell]}): profit ${profit}, new best.`);
      } else {
        arr.mark(buy, 'active').mark(sell, profit <= 0 ? 'bad' : 'compare');
        vars.mark('profit', profit <= 0 ? 'bad' : 'active');
        yield v.frame(
          6,
          profit <= 0
            ? `Buy day ${buy} (${prices[buy]}), sell day ${sell} (${prices[sell]}): ${profit} loses or breaks even, yet brute force keeps testing from day ${buy}.`
            : `Buy day ${buy} (${prices[buy]}), sell day ${sell} (${prices[sell]}): profit ${profit} ≤ best (${best}).`,
        );
      }
    }
    if (buy !== bestBuy && buy !== bestSell) arr.keep(buy, 'done');
  }

  arr.pointer('buy', bestBuy >= 0 ? bestBuy : null).pointer('sell', bestSell >= 0 ? bestSell : null);
  arr.range(bestBuy >= 0 ? bestBuy : null, bestSell >= 0 ? bestSell : undefined);
  vars.mark('pairs', 'active');
  yield v.frame(
    9,
    best > 0
      ? `Checked all ${pairs} buy/sell pairs; best profit is ${best} (day ${bestBuy} → day ${bestSell}). One pass would inspect ${n} days.`
      : `Checked all ${pairs} pairs; every trade lost money or broke even, so return 0.`,
    'aha',
  );
  return best;
}

const trace: TraceFn<{ prices: number[] }> = (input, v) => capped(run(input, v));

export default trace;
