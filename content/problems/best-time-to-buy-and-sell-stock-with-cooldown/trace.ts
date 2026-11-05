import type { TraceFn } from '@viz';

const FRAME_BUDGET = 1500;
const MIN_VALUE = -2147483648;
const HOLD = 0;
const SOLD = 1;
const REST = 2;
const OLD = 0;
const NEW = 1;

const fmt = (x: number) => (x === MIN_VALUE ? '−∞' : x < 0 ? `−${-x}` : String(x));

const trace: TraceFn<{ prices: number[] }> = function* ({ prices }, v) {
  const n = prices.length;
  const arr = v.array('prices', prices);
  const machine = v.graph('state machine  (end of each day)', { directed: true });
  machine.node('hold', 'hold', { x: 1, y: 1 }).node('rest', 'rest', { x: 0, y: 0 }).node('sold', 'sold', { x: 2, y: 0 });
  machine.edge('rest', 'hold', 'buy −p').edge('hold', 'sold', 'sell +p').edge('sold', 'rest', 'cooldown');
  machine.edge('hold', 'hold').edge('rest', 'rest');
  const grid = v.grid('the only memory: three numbers, plus today’s three while they are computed', [['', ''], ['', ''], ['', '']], {
    rowLabels: ['hold', 'sold', 'rest'],
    colLabels: ['end of yesterday', 'end of today'],
  });
  let budget = FRAME_BUDGET;
  const live = () => budget-- > 0;

  let hold = 0 - prices[0];
  grid.set(HOLD, OLD, fmt(hold)).mark(HOLD, OLD, 'active');
  arr.pointer('day', 0).mark(0, 'active');
  machine.mark('hold', 'active');
  yield v.frame(3, `Day 0: the only way to end it holding a share is to buy it now, so hold = ${fmt(hold)}.`);
  let sold = MIN_VALUE;
  grid.set(SOLD, OLD, fmt(sold)).mark(SOLD, OLD, 'active');
  machine.mark('sold', 'active');
  yield v.frame(
    4,
    'Nothing can be sold on day 0, so sold starts at Integer.MIN_VALUE, standing in for −∞: an impossible state that never wins a max. It is only ever compared, never added to, so it cannot overflow.',
  );
  let rest = 0;
  grid.set(REST, OLD, 0).mark(REST, OLD, 'active');
  machine.mark('rest', 'active');
  yield v.frame(5, 'Doing nothing on day 0 leaves rest = 0. These three numbers are all the memory this solution ever uses.');

  let labelled = false;
  for (let day = 1; day < n; day++) {
    const p = prices[day];
    const buy = rest - p;
    const newHold = Math.max(hold, buy);
    grid.set(HOLD, NEW, fmt(newHold));
    if (live()) {
      arr.pointer('day', day).mark(day, 'active');
      grid.mark(HOLD, NEW, 'active').mark(HOLD, OLD, 'compare').mark(REST, OLD, 'compare');
      machine.mark('hold', 'active');
      machine.markEdge('hold', 'hold', hold >= buy ? 'active' : 'muted').markEdge('rest', 'hold', buy > hold ? 'active' : 'muted');
      const why = day === 1 ? ' Buying reads rest, never sold: that missing arrow is the cooldown.' : '';
      yield v.frame(
        7,
        `newHold: keep yesterday's share (${fmt(hold)}) or buy today out of rest (${rest} − ${p} = ${fmt(buy)}).${why} max = ${fmt(newHold)}.`,
      );
    }

    const newSold = hold + p;
    grid.set(SOLD, NEW, fmt(newSold));
    if (live()) {
      arr.pointer('day', day).mark(day, 'active');
      grid.mark(SOLD, NEW, 'active').mark(HOLD, OLD, 'compare');
      machine.mark('sold', 'active').markEdge('hold', 'sold', 'active');
      yield v.frame(
        8,
        `newSold: sell the share held at the end of yesterday at today's price: ${fmt(hold)} + ${p} = ${fmt(newSold)}.${day === 1 ? " It must read yesterday's hold, which is why hold isn't overwritten yet." : ''}`,
      );
    }

    const newRest = Math.max(rest, sold);
    grid.set(REST, NEW, fmt(newRest));
    if (live()) {
      arr.pointer('day', day).mark(day, 'active');
      grid.mark(REST, NEW, 'active').mark(REST, OLD, 'compare').mark(SOLD, OLD, 'compare');
      machine.mark('rest', 'active');
      machine.markEdge('rest', 'rest', rest >= sold ? 'active' : 'muted').markEdge('sold', 'rest', sold > rest ? 'active' : 'muted');
      const insight: boolean = !labelled && sold > rest;
      labelled ||= insight;
      yield v.frame(
        9,
        insight
          ? `newRest: yesterday's sale (${fmt(sold)}) beats staying idle (${rest}). Today is that sale's cooldown, so its profit reaches rest only now and can fund a buy from tomorrow on.`
          : `newRest: stay idle (${fmt(rest)}) or sit out the cooldown after yesterday's sale (${fmt(sold)}). max = ${fmt(newRest)}.`,
        insight ? 'insight' : undefined,
      );
    }

    hold = newHold;
    sold = newSold;
    rest = newRest;
    grid.set(HOLD, OLD, fmt(hold)).set(SOLD, OLD, fmt(sold)).set(REST, OLD, fmt(rest));
    grid.set(HOLD, NEW, '').set(SOLD, NEW, '').set(REST, NEW, '');
    arr.keep(day - 1, 'done');
    if (live()) {
      grid.mark(HOLD, OLD, 'found').mark(SOLD, OLD, 'found').mark(REST, OLD, 'found');
      yield v.frame(
        10,
        day === 1
          ? `Lines 10–12: only now do all three move into hold, sold and rest. Day ${day - 1}'s numbers are never needed again, so the memory stays three numbers however long the price list is.`
          : `Day ${day} is done: hold = ${fmt(hold)}, sold = ${fmt(sold)}, rest = ${fmt(rest)}. Day ${day - 1}'s values are dropped.`,
      );
    }
  }

  const answer = Math.max(sold, rest);
  arr.pointer('day', null);
  grid.keep(sold >= rest ? SOLD : REST, OLD, 'found').mark(HOLD, OLD, 'muted');
  machine.mark('hold', 'muted');
  yield v.frame(
    14,
    `${budget < 0 ? 'The animation skipped later days, which repeat the same pattern. ' : ''}Ending while still holding a share only wastes money, so the answer is max(sold, rest) = max(${fmt(sold)}, ${fmt(rest)}) = ${answer}.`,
  );
  return answer;
};

export default trace;
