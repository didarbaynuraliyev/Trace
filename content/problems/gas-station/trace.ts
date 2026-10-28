import type { TraceFn } from '@viz';

const trace: TraceFn<{ gas: number[]; cost: number[] }> = function* ({ gas, cost }, v) {
  const n = gas.length;
  const gasArr = v.array('gas  (fuel you can take at station i)', gas);
  const costArr = v.array('cost  (fuel burned driving from i to the next station)', cost);
  const gains = v.array('gain = gas − cost', gas.map(() => null));
  const vars = v.vars();
  let total = 0;
  let tank = 0;
  let start = 0;
  let labelled = false;
  let frames = 0;
  const room = () => frames++ < 1500;
  const span = (a: number, b: number) => (a === b ? `station ${a}` : `stations ${a}..${b}`);

  vars.set('total', total).set('tank', tank).set('start', start).mark('start', 'active');
  gains.pointer('start', 0);
  yield v.frame(
    5,
    'Try station 0 as the start. tank is the fuel left if the car had started at start; total adds up every station\'s gain and decides at the end whether any start can work.',
  );

  for (let i = 0; i < n; i++) {
    const gain = gas[i] - cost[i];
    total += gain;
    tank += gain;
    if (room()) {
      gasArr.pointer('i', i).mark(i, 'active');
      costArr.pointer('i', i).mark(i, 'active');
      gains.set(i, gain).pointer('i', i).mark(i, 'active').range(start, i);
      vars.set('i', i).set('gain', gain).set('total', total).set('tank', tank).mark('tank', tank < 0 ? 'bad' : 'active');
      const effect = gain > 0 ? `adds ${gain}` : gain < 0 ? `loses ${-gain}` : 'breaks even';
      const verdict = tank < 0
        ? `The tank would drop to ${tank} before the next station, which is impossible.`
        : `The tank holds ${tank} on arrival at the next station, so the drive from ${start} is still alive.`;
      yield v.frame(9, `Station ${i}: take ${gas[i]}, burn ${cost[i]}, so this leg ${effect}. ${verdict}`);
    }

    if (tank < 0) {
      const from = start;
      const arrived = tank - gain;
      start = i + 1;
      tank = 0;
      if (!room()) continue;
      for (let k = from; k <= i; k++) gains.keep(k, 'muted').mark(k, 'bad');
      gains.range(null).pointer('start', start < n ? start : null);
      vars.set('start', start).set('tank', tank).mark('start', 'active');
      const label = !labelled && i > from ? 'insight' : undefined;
      if (label) labelled = true;
      const middle = from + 1 === i
        ? `Station ${i} is hopeless too: the drive from ${from} arrived there with ${arrived} to spare and still failed, so arriving with nothing can only be worse.`
        : `Stations ${from + 1}..${i} are hopeless too: the drive from ${from} reached each of them with tank ≥ 0, so starting at any of them with an empty tank arrives at ${i} with less and fails as well.`;
      const note = i > from
        ? `The drive from ${from} runs dry leaving station ${i}. ${middle} Skip ${span(from, i)}: start = ${start}.`
        : `Starting at ${from} can't even reach the next station. Skip it: start = ${start} with an empty tank.`;
      yield v.frame(11, note, label);
    }
  }

  gasArr.pointer('i', null);
  costArr.pointer('i', null);
  gains.pointer('i', null);
  if (total < 0) {
    vars.mark('total', 'bad');
    gains.range(null);
    yield v.frame(15, `total = ${total}: the whole loop burns more fuel than all the stations offer together, so no start can work. Return -1.`, 'aha');
    return -1;
  }
  gains.range(start, n - 1).keep(start, 'found');
  gasArr.keep(start, 'found');
  costArr.keep(start, 'found');
  vars.mark('total', 'found').mark('start', 'found');
  const tail = start === 0
    ? 'The tank never ran dry, so station 0 works.'
    : `From ${start} to the end the tank never ran dry. The stations before ${start} lose fuel overall, but total = ${total} ≥ 0 means the surplus gathered from ${start} covers that loss.`;
  yield v.frame(15, `${tail} Return ${start}.`, 'aha');
  return start;
};

export default trace;
