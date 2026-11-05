import type { TraceFn } from '@viz';

const FRAME_BUDGET = 1500;
const CELL_BUDGET = 40_000_000;
const frameBudget = (cells: number) => Math.max(200, Math.min(FRAME_BUDGET, Math.floor(CELL_BUDGET / Math.max(1, cells))));
const legsOf = (k: number) => `${k.toLocaleString('en-US')} leg${k === 1 ? '' : 's'}`;

const trace: TraceFn<{ gas: number[]; cost: number[] }> = function* ({ gas, cost }, v) {
  const n = gas.length;
  const gasArr = v.array('gas  (fuel you can take at station i)', gas);
  const costArr = v.array('cost  (fuel burned driving from i to the next station)', cost);
  const tanks = v.array('tank after the leg from i  (current attempt)', gas.map(() => null));
  const vars = v.vars();
  let budget = frameBudget(3 * n);
  const live = () => budget-- > 0;
  const driven = new Array<boolean>(n).fill(false);
  let total = 0;
  let repeated = 0;
  let explainedRepeat = false;

  vars.set('legs simulated', 0).set('driven again', 0);
  yield v.frame(
    3,
    `Try every station as the start and simulate the drive from it, leg by leg, until the tank goes negative or the car gets all the way around. legs simulated counts every leg of every attempt; the one-pass scan reads each of the ${n} stations once.`,
  );

  for (let start = 0; start < n; start++) {
    let tank = 0;
    let legs = 0;
    const touched: number[] = [];
    tanks.pointer('start', start);
    vars.set('start', start).set('tank', tank).set('legs', legs).mark('start', 'active');
    if (live()) {
      gasArr.pointer('i', null);
      costArr.pointer('i', null);
      yield v.frame(
        5,
        start === 0
          ? 'Start at station 0 with an empty tank.'
          : `Start over at station ${start} with an empty tank. Nothing the earlier attempts worked out is reused.`,
      );
    }

    while (legs < n) {
      const i = (start + legs) % n;
      const before = tank;
      tank += gas[i] - cost[i];
      total++;
      const again = driven[i];
      driven[i] = true;
      if (again) repeated++;
      tanks.set(i, tank).keep(i, tank < 0 ? 'bad' : 'done');
      touched.push(i);
      vars.set('i', i).set('tank', tank).set('legs simulated', total).set('driven again', repeated);
      if (live()) {
        gasArr.pointer('i', i).mark(i, again ? 'bad' : 'active');
        costArr.pointer('i', i).mark(i, again ? 'bad' : 'active');
        tanks.mark(i, tank < 0 ? 'bad' : 'active');
        vars.mark('tank', tank < 0 ? 'bad' : 'active').mark('legs simulated', 'active');
        if (again) vars.mark('driven again', 'bad');
        let note = `Leg from station ${i}: tank = ${before} + ${gas[i]} − ${cost[i]} = ${tank}.`;
        note += tank < 0 ? ' Negative: the car runs dry before the next station.' : ' Still ≥ 0, so keep driving.';
        if (again && !explainedRepeat) {
          explainedRepeat = true;
          note += ` Station ${i} turns red: an earlier attempt already drove this leg, and this one drives it again.`;
        }
        yield v.frame(9, note);
      }
      if (tank < 0) {
        if (live()) {
          vars.mark('start', 'bad');
          const next = start + 1 < n ? `try station ${start + 1}` : 'no stations are left to try';
          yield v.frame(11, `The attempt from ${start} dies on leg ${legs + 1}, so break out: ${next}.`);
        }
        break;
      }
      legs++;
      vars.set('legs', legs);
    }

    if (legs === n) {
      gasArr.pointer('i', null);
      costArr.pointer('i', null);
      tanks.keep(touched, 'found');
      gasArr.keep(start, 'found');
      costArr.keep(start, 'found');
      vars.mark('start', 'found').mark('legs simulated', 'active');
      yield v.frame(
        16,
        `${budget < 0 ? 'The animation skipped some steps, but the counters are exact. ' : ''}legs = ${n}: from station ${start} the tank never went negative all the way around. Return ${start}, after ${legsOf(total)} simulated, ${repeated.toLocaleString('en-US')} of them driven again. On the stress test every attempt before the answer gets almost all the way around: about 2·10¹⁰ legs at n = 2·10⁵.`,
      );
      return start;
    }
    for (const k of touched) tanks.set(k, null).keep(k, null);
  }

  gasArr.pointer('i', null);
  costArr.pointer('i', null);
  tanks.pointer('start', null);
  vars.mark('legs simulated', 'active').mark('driven again', 'bad');
  yield v.frame(
    19,
    `${budget < 0 ? 'The animation skipped some steps, but the counters are exact. ' : ''}Every start ran dry, so return -1. That took ${legsOf(total)}, ${repeated.toLocaleString('en-US')} of them driven again. The one-pass scan reads each station once and reaches the same answer from total < 0.`,
  );
  return -1;
};

export default trace;
