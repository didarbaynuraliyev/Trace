import type { TraceFn } from '@viz';

const FRAME_BUDGET = 1500;
const HOLD = 0;
const SOLD = 1;
const REST = 2;

const fmt = (x: number) => (x === -Infinity ? '−∞' : x < 0 ? `−${-x}` : String(x));

const trace: TraceFn<{ prices: number[] }> = function* ({ prices }, v) {
  const n = prices.length;
  const arr = v.array('prices', prices);
  const machine = v.graph('state machine  (end of each day)', { directed: true });
  machine.node('hold', 'hold', { x: 1, y: 1 }).node('rest', 'rest', { x: 0, y: 0 }).node('sold', 'sold', { x: 2, y: 0 });
  machine.edge('rest', 'hold', 'buy −p').edge('hold', 'sold', 'sell +p').edge('sold', 'rest', 'cooldown');
  machine.edge('hold', 'hold').edge('rest', 'rest');
  const blank = [0, 1, 2].map(() => prices.map((): number | string => ''));
  const grid = v.grid('best profit at the end of each day, by state', blank, {
    rowLabels: ['hold', 'sold', 'rest'],
    colLabels: prices.map((p, d) => `d${d} $${p}`),
  });
  const hold: number[] = new Array<number>(n).fill(0);
  const sold: number[] = new Array<number>(n).fill(0);
  const rest: number[] = new Array<number>(n).fill(0);

  hold[0] = 0 - prices[0];
  grid.set(HOLD, 0, hold[0]).set(REST, 0, 0).mark(HOLD, 0, 'active');
  arr.pointer('day', 0).mark(0, 'active');
  machine.mark('hold', 'active');
  yield v.frame(
    7,
    `Day 0: the only way to end the day holding a share is to buy it now, so hold = ${fmt(hold[0])}. Doing nothing leaves rest = 0.`,
  );
  sold[0] = -Infinity;
  grid.set(SOLD, 0, '−∞').mark(SOLD, 0, 'active');
  machine.mark('sold', 'active');
  yield v.frame(8, 'Nothing can be sold on day 0, so sold starts as −∞: an impossible state that never wins a max.');

  let budget = FRAME_BUDGET;
  let labelled = false;
  for (let day = 1; day < n; day++) {
    const p = prices[day];
    const show = budget > 0;
    if (show) budget -= 3;

    const keep = hold[day - 1];
    const buy = rest[day - 1] - p;
    hold[day] = Math.max(keep, buy);
    grid.set(HOLD, day, hold[day]);
    if (show) {
      arr.pointer('day', day).mark(day, 'active');
      grid.mark(HOLD, day, 'active').mark(HOLD, day - 1, 'compare').mark(REST, day - 1, 'compare');
      machine.mark('hold', 'active');
      machine.markEdge('hold', 'hold', keep >= buy ? 'active' : 'muted').markEdge('rest', 'hold', buy > keep ? 'active' : 'muted');
      const why = day === 1 ? ' Buying reads rest, never sold: that missing arrow is the cooldown.' : '';
      yield v.frame(
        10,
        `hold: keep yesterday's share (${fmt(keep)}) or buy today out of rest (${rest[day - 1]} − ${p} = ${fmt(buy)}).${why} max = ${fmt(hold[day])}.`,
      );
    }

    sold[day] = hold[day - 1] + p;
    grid.set(SOLD, day, sold[day]);
    if (show) {
      arr.mark(day, 'active');
      grid.mark(SOLD, day, 'active').mark(HOLD, day - 1, 'compare');
      machine.mark('sold', 'active').markEdge('hold', 'sold', 'active');
      yield v.frame(11, `sold: sell the share held at the end of yesterday at today's price: ${fmt(keep)} + ${p} = ${fmt(sold[day])}.`);
    }

    const idle = rest[day - 1];
    const cooled = sold[day - 1];
    rest[day] = Math.max(idle, cooled);
    grid.set(REST, day, rest[day]);
    if (show) {
      arr.mark(day, 'active');
      grid.mark(REST, day, 'active').mark(REST, day - 1, 'compare').mark(SOLD, day - 1, 'compare');
      machine.mark('rest', 'active');
      machine.markEdge('rest', 'rest', idle >= cooled ? 'active' : 'muted').markEdge('sold', 'rest', cooled > idle ? 'active' : 'muted');
      const insight: boolean = !labelled && cooled > idle;
      labelled ||= insight;
      yield v.frame(
        12,
        insight
          ? `rest: yesterday's sale (${fmt(cooled)}) beats staying idle (${idle}). Today is that sale's cooldown, so its profit reaches rest only now and can fund a buy from tomorrow on.`
          : `rest: stay idle (${fmt(idle)}) or sit out the cooldown after yesterday's sale (${fmt(cooled)}). max = ${fmt(rest[day])}.`,
        insight ? 'insight' : undefined,
      );
    }
  }

  const last = n - 1;
  const answer = Math.max(sold[last], rest[last]);
  arr.pointer('day', null);
  grid.keep(sold[last] >= rest[last] ? SOLD : REST, last, 'found').mark(HOLD, last, 'muted');
  machine.mark('hold', 'muted');
  yield v.frame(
    14,
    `Ending while still holding a share only wastes money, so the answer is max(sold, rest) on the last day = max(${fmt(sold[last])}, ${fmt(rest[last])}) = ${answer}.`,
  );
  return answer;
};

export default trace;
