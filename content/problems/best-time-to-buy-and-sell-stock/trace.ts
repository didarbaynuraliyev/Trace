import type { TraceFn } from '@viz';

const trace: TraceFn<{ prices: number[] }> = function* ({ prices }, v) {
  const arr = v.array('prices', prices, { style: 'bars' });
  const vars = v.vars();
  let buy = 0;
  let minPrice = prices[0];
  let best = 0;
  let bestBuy = -1;
  let bestSell = -1;
  let labelled = false;
  const paint = () => {
    for (let i = 0; i < prices.length; i++) {
      const inBest = i === bestBuy || i === bestSell;
      arr.keep(i, inBest ? 'found' : i < buy ? 'muted' : null);
    }
  };

  arr.pointer('buy', 0).range(0, 0).mark(0, 'compare');
  vars.set('minPrice', minPrice).mark('minPrice', 'active');
  yield v.frame(3, `Day 0 is the only day seen so far, so ${minPrice} is the cheapest price to buy at.`);

  vars.set('best', 0).mark('best', 'active');
  yield v.frame(4, 'Nothing has been sold yet, so the best profit starts at 0.');

  for (let day = 1; day < prices.length; day++) {
    const price = prices[day];
    vars.set('day', day);
    arr.pointer('sell', day).range(buy, day).mark(day, 'active').mark(buy, 'compare');
    yield v.frame(6, `Day ${day}: is ${price} cheaper than the best buy price so far, ${minPrice}?`);

    if (price < minPrice) {
      const label = best > 0 && !labelled ? 'insight' : undefined;
      if (label) labelled = true;
      buy = day;
      minPrice = price;
      paint();
      arr.pointer('buy', day).range(day, day).mark(day, 'compare');
      vars.set('minPrice', minPrice).mark('minPrice', 'active');
      const kept = best > 0 ? ` The best profit ${best} found earlier is kept.` : '';
      yield v.frame(
        7,
        `Yes. Any later sale earns more buying at ${price} than at the old buy day, so the buy day jumps to day ${day}.${kept}`,
        label,
      );
      continue;
    }

    const profit = price - minPrice;
    vars.set('profit', profit).mark('profit', 'active');
    if (profit > best) {
      const previous = best;
      best = profit;
      bestBuy = buy;
      bestSell = day;
      paint();
      vars.set('best', best).mark('best', 'found');
      yield v.frame(9, `No, so try selling today: ${price} − ${minPrice} = ${profit}, more than the best so far (${previous}). Record it.`);
    } else {
      yield v.frame(9, `No, so try selling today: ${price} − ${minPrice} = ${profit}, which doesn't beat the best (${best}).`);
    }
  }

  arr.pointer('sell', null).range(null);
  if (best > 0) {
    arr.pointer('buy', bestBuy).pointer('sell', bestSell).range(bestBuy, bestSell);
    vars.mark('best', 'found');
    yield v.frame(
      12,
      `Every day has been tried as a sell day. The best trade buys at ${prices[bestBuy]} on day ${bestBuy} and sells at ${prices[bestSell]} on day ${bestSell}: profit ${best}.`,
    );
  } else {
    arr.pointer('buy', null);
    vars.mark('best', 'found');
    yield v.frame(12, 'No day sold above an earlier price, so the best plan is not to trade at all: profit 0.');
  }
  return best;
};

export default trace;
