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

  bars.keep(Array.from({ length: n }, (_, k) => k), 'muted');
  vars.set('target', target);
  yield v.frame(
    3,
    `${n} car${n === 1 ? '' : 's'} head for mile ${target}. Each bar is the time a car would need if the road were empty: (target − position) / speed.`,
  );

  const order = position.map((_, i) => i).sort((a, b) => position[b] - position[a]);
  bars.setAll(order.map((i) => round(arrivalOf(i))));
  vars.set('fleets', 0).set('slowest', 0);
  yield v.frame(
    8,
    'Sort the cars by position, nearest the target first. Because fleet arrival times can only grow as we move backwards, one variable slowest tracks the fleet ahead.',
  );

  let fleets = 0;
  let slowest = 0;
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
    yield v.frame(12, `On an empty road, the car at mile ${p} would need ${formula} h.`);

    if (arrival > slowest) {
      const prev = slowest;
      fleets++;
      slowest = arrival;
      leaders.push(p);
      bars.keep(k, 'found').mark(k, 'found');
      road?.keep(p, 'found').mark(p, 'found');
      vars.set('fleets', fleets).set('slowest', `${fmt(slowest)} h`).mark('fleets', 'found').mark('slowest', 'found');
      yield v.frame(
        15,
        fleets === 1
          ? `${fmt(arrival)} > 0: no fleet is ahead of it, so it leads fleet #1 and sets slowest = ${fmt(slowest)} h.`
          : `${fmt(arrival, prev)} > ${fmt(prev, arrival)}: it would arrive after the fleet ahead, so it never catches up. Fleet #${fleets} starts with slowest = ${fmt(slowest)} h.`,
      );
      continue;
    }

    bars.keep(k, 'done').mark(k, 'active');
    road?.keep(p, 'done').mark(p, 'active');
    vars.mark('slowest', 'compare');
    const insight: boolean = !labelled;
    labelled = true;
    yield v.frame(
      13,
      arrival === slowest
        ? `${fmt(arrival)} = ${fmt(slowest)}: it reaches the fleet ahead exactly at the target. Meeting at the finish still counts, so slowest stays ${fmt(slowest)} h.`
        : `${fmt(arrival, slowest)} < ${fmt(slowest, arrival)}: arriving first would mean passing the fleet ahead, which is not allowed. It catches up and arrives with that fleet at ${fmt(slowest)} h.`,
      insight ? 'insight' : undefined,
    );
  }

  bars.pointer('car', null);
  road?.pointer('car', null);
  vars.mark('fleets', 'found');
  yield v.frame(
    18,
    fleets === 1
      ? `1 fleet arrives, led by the car at mile ${leaders[0]}.${n > 1 ? ' Every other car merged into it.' : ''}`
      : `${fleets} fleets arrive, led by the cars at miles ${list(leaders)}.${fleets < n ? ' Every other car merged into the fleet in front of it.' : ' No car ever caught another.'}`,
    'aha',
  );
  return fleets;
};

export default trace;
