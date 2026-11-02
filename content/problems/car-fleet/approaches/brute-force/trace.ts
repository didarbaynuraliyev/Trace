import type { TraceFn } from '@viz';

const LIMIT = 1500;
const round = (x: number, digits = 2) => Math.round(x * 10 ** digits) / 10 ** digits;

function fmt(x: number, other?: number): string {
  let digits = 2;
  while (other !== undefined && other !== x && round(x, digits) === round(other, digits) && digits < 12) digits++;
  return String(round(x, digits));
}

const trace: TraceFn<{ target: number; position: number[]; speed: number[] }> = function* ({ target, position, speed }, v) {
  const n = position.length;
  const arrivalOf = (i: number) => (target - position[i]) / speed[i];
  const posArr = v.array('position', position);
  const bars = v.array('empty-road arrival (h)', position.map((_, i) => round(arrivalOf(i))), { style: 'bars' });
  const vars = v.vars();

  let fleets = 0;
  let checks = 0;
  let frames = 0;
  let capped = false;
  const emit = (line: number, note: string, label?: string) => {
    if (frames >= LIMIT) {
      capped = true;
      return null;
    }
    frames++;
    return v.frame(line, note, label);
  };

  vars.set('target', target).set('fleets', 0).set('checks', 0);
  const f0 = emit(4, `Without sorting, check every car i against all ${n} cars j to see whether any car ahead blocks it.`);
  if (f0) yield f0;

  for (let i = 0; i < n; i++) {
    const myArrival = arrivalOf(i);
    let caught = false;

    if (!capped) {
      posArr.pointer('i', i).pointer('j', null).mark(i, 'active');
      bars.pointer('i', i).pointer('j', null).mark(i, 'active');
      vars.set('myArrival', `${fmt(myArrival)} h`).set('caught', false).mark('myArrival', 'active');
      const fi = emit(6, `Car i = ${i} at mile ${position[i]} needs (${target} − ${position[i]}) / ${speed[i]} = ${fmt(myArrival)} h on an empty road.`);
      if (fi) yield fi;
    }

    for (let j = 0; j < n; j++) {
      checks++;
      if (position[j] > position[i]) {
        const aheadArrival = arrivalOf(j);
        if (aheadArrival >= myArrival) {
          caught = true;
          if (!capped) {
            posArr.pointer('j', j).mark(i, 'active').mark(j, 'compare');
            bars.pointer('j', j).mark(i, 'active').mark(j, 'compare');
            vars.set('checks', checks).set('aheadArrival', `${fmt(aheadArrival, myArrival)} h`).set('caught', true).mark('caught', 'bad');
            const fj = emit(
              12,
              `j = ${j} is ahead (${position[j]} > ${position[i]}) and needs ${fmt(aheadArrival, myArrival)} h ≥ ${fmt(myArrival, aheadArrival)} h: car ${i} catches up and merges.`,
            );
            if (fj) yield fj;
          }
          break;
        }
        if (!capped) {
          posArr.pointer('j', j).mark(i, 'active').mark(j, 'compare');
          bars.pointer('j', j).mark(i, 'active').mark(j, 'compare');
          vars.set('checks', checks).set('aheadArrival', `${fmt(aheadArrival, myArrival)} h`);
          const fj = emit(
            11,
            `j = ${j} is ahead (${position[j]} > ${position[i]}), but finishes in ${fmt(aheadArrival, myArrival)} h < ${fmt(myArrival, aheadArrival)} h — car ${i} never catches it.`,
          );
          if (fj) yield fj;
        }
      } else if (!capped && n <= 10) {
        posArr.pointer('j', j).mark(i, 'active').mark(j, 'bad');
        bars.pointer('j', j).mark(i, 'active').mark(j, 'bad');
        vars.set('checks', checks).mark('checks', 'bad');
        const fj = emit(
          9,
          j === i
            ? `j = ${j} is car ${i} itself (${position[j]} ≯ ${position[i]}) — wasted check.`
            : `j = ${j} is behind car ${i} (${position[j]} < ${position[i]}) — cannot block it, wasted check.`,
        );
        if (fj) yield fj;
      }
    }

    if (!caught) {
      fleets++;
      posArr.keep(i, 'found');
      bars.keep(i, 'found');
      if (!capped) {
        posArr.pointer('j', null).mark(i, 'found');
        bars.pointer('j', null).mark(i, 'found');
        vars.set('checks', checks).set('fleets', fleets).mark('fleets', 'found');
        const fd = emit(18, `No car ahead held up car ${i}, so it leads fleet #${fleets}.`);
        if (fd) yield fd;
      }
    } else {
      posArr.keep(i, 'done');
      bars.keep(i, 'done');
    }
  }

  posArr.pointer('i', null).pointer('j', null);
  bars.pointer('i', null).pointer('j', null);
  vars.set('checks', checks).set('fleets', fleets).mark('fleets', 'found');
  if (checks > n) vars.mark('checks', 'bad');
  yield v.frame(
    21,
    capped
      ? `Animation capped early; ${fleets} fleet${fleets === 1 ? '' : 's'} found after ${checks} pair checks.`
      : `${fleets} fleet${fleets === 1 ? '' : 's'} arrive after ${checks} pair checks for ${n} cars.`,
    'aha',
  );
  return fleets;
};

export default trace;
