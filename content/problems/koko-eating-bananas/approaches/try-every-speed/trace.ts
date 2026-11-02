import type { TraceFn } from '@viz';

const trace: TraceFn<{ piles: number[]; h: number }> = function* ({ piles, h }, v) {
  const n = piles.length;
  const max = Math.max(...piles);
  const bars = v.array('piles', piles, { style: 'bars' });
  const cost = v.array('hours for each pile at this speed', piles.map(() => null));
  const axis = max <= 40
    ? v.array('candidate speeds  (index = speed)', Array.from({ length: max + 1 }, (_, k) => k))
    : null;
  const vars = v.vars();
  const hrs = (k: number) => `${k} hour${k === 1 ? '' : 's'}`;
  let divisions = 0;

  let speed = 1;
  vars.set('h', h).set('speed', speed).set('divisions', divisions);
  axis?.keep(0, 'muted').pointer('speed', speed);
  yield v.frame(
    3,
    `Start at the slowest possible speed, 1 banana per hour. Each speed that misses the deadline is replaced by the next one up, so the first speed that fits is the smallest.`,
  );

  for (;;) {
    let hours = 0;
    cost.setAll(piles.map(() => null));
    vars.set('hours', hours);
    axis?.pointer('speed', speed).mark(speed, 'active');
    for (let i = 0; i < n; i++) {
      const need = Math.floor((piles[i] + speed - 1) / speed);
      hours += need;
      divisions++;
      cost.set(i, need).mark(i, 'active');
      bars.mark(i, 'active');
      axis?.mark(speed, 'active');
      vars.set('hours', hours).set('divisions', divisions).mark('hours', 'active').mark('divisions', 'active');
      const note = speed === 1
        ? `At speed 1 pile ${i} takes one hour per banana: ${hrs(need)}. Running total: ${hrs(hours)}.`
        : piles[i] < speed
          ? `Pile ${i} has ${piles[i]} bananas, fewer than ${speed}: still a whole hour. Running total: ${hrs(hours)}.`
          : `Pile ${i}: ⌈${piles[i]} / ${speed}⌉ = ${hrs(need)}. Running total: ${hrs(hours)}.`;
      yield v.frame(13, note);
    }

    const sum = n <= 6 ? `${cost.values.join(' + ')} = ${hours}` : `${hours}`;
    axis?.mark(speed, 'active');
    if (hours > h) {
      vars.mark('hours', 'bad');
      yield v.frame(4, `At speed ${speed} the piles take ${sum} hours > h = ${h}. Too slow.`);
      axis?.keep(speed, 'bad');
      speed++;
      vars.set('speed', speed).mark('speed', 'active');
      axis?.pointer('speed', speed).mark(speed, 'active');
      yield v.frame(
        5,
        speed === 2
          ? `Try speed 2. Every new speed means another full pass over all ${n} piles, and nothing learned at speed 1 is reused.`
          : `Try speed ${speed}. That is pass number ${speed} over the piles.`,
      );
      continue;
    }

    vars.mark('hours', 'found');
    yield v.frame(4, `At speed ${speed} the piles take ${sum} hours ≤ h = ${h}. This is the first speed that fits.`);
    break;
  }

  axis?.keep(speed, 'found').pointer('speed', speed);
  vars.mark('speed', 'found').mark('divisions', 'active');
  yield v.frame(
    7,
    `Return ${speed}. It took ${speed} passes and ${divisions} divisions. With piles of 10⁹ bananas the answer can be near 10⁹, which means 10⁹ passes over 10⁴ piles.`,
    'aha',
  );
  return speed;
};

export default trace;
