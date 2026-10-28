import type { TraceFn } from '@viz';

const trace: TraceFn<{ piles: number[]; h: number }> = function* ({ piles, h }, v) {
  const max = Math.max(...piles);
  const bars = v.array('piles', piles, { style: 'bars' });
  const cost = v.array('hours for each pile at this speed', piles.map(() => null));
  const axis = max <= 40
    ? v.array('candidate speeds  (index = speed)', Array.from({ length: max + 1 }, (_, k) => k))
    : null;
  const vars = v.vars();
  const hrs = (k: number) => `${k} hour${k === 1 ? '' : 's'}`;
  let lo = 1;
  let hi = 0;
  let iteration = 0;
  let discarded = false;

  const showWindow = () => {
    if (!axis) return;
    axis.pointer('lo', lo).pointer('hi', hi).range(lo, hi);
  };
  const mute = (from: number, to: number) => {
    if (!axis) return;
    for (let k = from; k <= to; k++) axis.keep(k, 'muted');
  };

  vars.set('h', h).set('lo', lo);
  axis?.keep(0, 'muted');
  yield v.frame(3, 'Koko eats at least one banana per hour, so the slowest speed worth trying is lo = 1.');

  hi = max;
  vars.set('hi', hi).mark('hi', 'active');
  bars.mark(piles.indexOf(max), 'compare');
  showWindow();
  yield v.frame(6, `At speed ${max}, the biggest pile, every pile takes exactly one hour. That is ${hrs(piles.length)} ≤ h = ${h}, so hi = ${max} always works.`);

  while (lo < hi) {
    const speed = lo + Math.floor((hi - lo) / 2);
    vars.set('speed', speed).set('hours', 0).mark('speed', 'active');
    axis?.pointer('speed', speed).mark(speed, 'active');
    cost.setAll(piles.map(() => null));
    yield v.frame(9, `The answer is somewhere in [${lo}, ${hi}]. Test the middle speed: ${lo} + (${hi} − ${lo}) / 2 = ${speed}.`);

    let hours = 0;
    const detailed = iteration === 0 || piles.length <= 6;
    for (let i = 0; i < piles.length; i++) {
      const need = Math.floor((piles[i] + speed - 1) / speed);
      hours += need;
      cost.set(i, need);
      if (!detailed) continue;
      vars.set('hours', hours).mark('hours', 'active');
      bars.mark(i, 'active');
      cost.mark(i, 'active');
      const note = iteration > 0
        ? `Pile ${i}: ⌈${piles[i]} / ${speed}⌉ = ${hrs(need)}. Running total: ${hrs(hours)}.`
        : piles[i] < speed
          ? `Pile ${i} has ${piles[i]} bananas, fewer than ${speed}: it still costs a whole hour, part of it spent waiting.`
          : piles[i] % speed === 0
            ? `Pile ${i}: ${piles[i]} / ${speed} = ${hrs(need)} exactly.`
            : `Pile ${i}: ⌈${piles[i]} / ${speed}⌉ = ${hrs(need)}. The last hour only finishes the ${piles[i] % speed} left over, but it still counts as a full hour.`;
      yield v.frame(22, note);
    }
    vars.set('hours', hours);
    const fits = hours <= h;
    vars.mark('hours', fits ? 'found' : 'bad');
    const sum = piles.length <= 6 ? `${cost.values.join(' + ')} = ${hours}` : `${hours}`;
    yield v.frame(10, fits
      ? `At speed ${speed} the piles take ${sum} hours ≤ h = ${h}. Fast enough.`
      : `At speed ${speed} the piles take ${sum} hours > h = ${h}. Too slow.`);

    const label = discarded ? undefined : 'insight';
    discarded = true;
    if (fits) {
      mute(speed + 1, hi);
      axis?.keep(speed, 'found');
      hi = speed;
      vars.set('hi', hi).mark('hi', 'active');
      showWindow();
      yield v.frame(11, `Any speed above ${speed} finishes at least as early, so none of them can be the smallest. Keep ${speed} as a candidate: hi = ${speed}.`, label);
    } else {
      mute(lo, speed);
      lo = speed + 1;
      vars.set('lo', lo).mark('lo', 'active');
      showWindow();
      yield v.frame(13, `Any speed up to ${speed} is slower still and also misses the deadline. Rule them all out: lo = ${speed} + 1 = ${lo}.`, label);
    }
    axis?.pointer('speed', null);
    iteration++;
  }

  axis?.keep(lo, 'found');
  vars.mark('lo', 'found');
  yield v.frame(16, `lo = hi = ${lo}: the only speed left is the slowest one that still finishes within ${hrs(h)}.`, 'aha');
  return lo;
};

export default trace;
