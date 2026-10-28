import type { TraceFn } from '@viz';

const round = (x: number, digits = 2) => Math.round(x * 10 ** digits) / 10 ** digits;

function fmt(x: number, other?: number): string {
  let digits = 2;
  while (other !== undefined && other !== x && round(x, digits) === round(other, digits) && digits < 12) digits++;
  const shown = round(x, digits);
  return String(shown);
}

function list(items: number[]): string {
  return items.length === 1 ? String(items[0]) : `${items.slice(0, -1).join(', ')} and ${items[items.length - 1]}`;
}

const trace: TraceFn<{ target: number; position: number[]; speed: number[] }> = function* ({ target, position, speed }, v) {
  const n = position.length;
  const arrivalOf = (i: number) => (target - position[i]) / speed[i];

  const roadCells = (): (string | null)[] => {
    const cells = new Array<string | null>(target + 1).fill(null);
    position.forEach((p, i) => (cells[p] = `${speed[i]} mph`));
    cells[target] = 'END';
    return cells;
  };
  const road = target <= 40 ? v.array('road  (speed of the car at each mile)', roadCells()) : null;
  const bars = v.array('arrival time on an empty road (hours)', position.map((_, i) => round(arrivalOf(i))), { style: 'bars' });
  const vars = v.vars();
  const stack = v.stack('fleets  (arrival time of each fleet leader)');

  bars.keep(Array.from({ length: n }, (_, k) => k), 'muted');
  vars.set('target', target);
  yield v.frame(
    3,
    `${n} car${n === 1 ? '' : 's'} head for mile ${target}. Each bar is the time a car would need if the road were empty: (target − position) / speed.`,
  );

  const order = position.map((_, i) => i).sort((a, b) => position[b] - position[a]);
  bars.setAll(order.map((i) => round(arrivalOf(i))));
  yield v.frame(8, 'Sort the cars by position, nearest the target first. A car can only be held up by cars ahead of it, so those are settled first.');

  const fleets: number[] = [];
  const leaders: number[] = [];
  let labelled = false;

  for (let k = 0; k < n; k++) {
    const i = order[k];
    const p = position[i];
    const s = speed[i];
    const arrival = arrivalOf(i);
    const formula = `(${target} − ${p}) / ${s} ${round(arrival) === arrival ? '=' : '≈'} ${fmt(arrival)}`;
    bars.keep(k, null).mark(k, 'active').pointer('car', k);
    road?.pointer('car', p).mark(p, 'active');
    vars.set('position', p).set('speed', s).set('arrival', formula).mark('arrival', 'active');
    yield v.frame(11, `On an empty road, the car at mile ${p} would need ${formula} h.`);

    const top = fleets[fleets.length - 1];
    if (fleets.length === 0 || arrival > top) {
      fleets.push(arrival);
      leaders.push(p);
      if (fleets.length > 1) stack.mark(fleets.length - 2, 'compare');
      stack.push(`${fmt(arrival)} h  (car at ${p})`).mark(fleets.length - 1, 'found');
      bars.keep(k, 'found').mark(k, 'found');
      road?.keep(p, 'found').mark(p, 'found');
      yield v.frame(
        13,
        fleets.length === 1
          ? 'No fleet is ahead of it, so it leads the first fleet. Push its arrival time.'
          : `${fmt(arrival, top)} > ${fmt(top, arrival)}: it would arrive after the fleet ahead, so it can never catch it. It leads a new fleet.`,
      );
      continue;
    }

    stack.mark(fleets.length - 1, 'compare');
    bars.keep(k, 'done').mark(k, 'active');
    road?.keep(p, 'done').mark(p, 'active');
    const insight = !labelled;
    labelled = true;
    yield v.frame(
      12,
      arrival === top
        ? `${fmt(arrival)} = ${fmt(top)}: it reaches the fleet ahead exactly at the target. Meeting at the finish still counts, so it joins that fleet.`
        : `${fmt(arrival, top)} < ${fmt(top, arrival)}: arriving first would mean passing the fleet ahead, which is not allowed. It catches up, slows down and arrives with that fleet at ${fmt(top)} h.`,
      insight ? 'insight' : undefined,
    );
  }

  bars.pointer('car', null);
  road?.pointer('car', null);
  fleets.forEach((_, k) => stack.mark(k, 'found'));
  yield v.frame(
    16,
    fleets.length === 1
      ? `1 fleet arrives, led by the car at mile ${leaders[0]}.${n > 1 ? ' Every other car merged into it.' : ''}`
      : `${fleets.length} fleets arrive, led by the cars at miles ${list(leaders)}.${fleets.length < n ? ' Every other car merged into the fleet in front of it.' : ' No car ever caught another.'}`,
    'aha',
  );
  return fleets.length;
};

export default trace;
