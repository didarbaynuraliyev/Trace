import type { TraceFn } from '@viz';

type Interval = [number, number];

const show = ([s, e]: Interval) => `[${s},${e}]`;
const letter = (k: number) => (k < 26 ? String.fromCharCode(65 + k) : String(k));
const plural = (n: number, word: string) => `${n} ${word}${n === 1 ? '' : 's'}`;
const upTo = (k: number) => Array.from({ length: k }, (_, i) => i);

const trace: TraceFn<{ intervals: number[][] }> = function* ({ intervals }, v) {
  const n = intervals.length;
  v.array(
    'meetings',
    intervals.map(([s, e], k) => `${letter(k)} ${show([s, e])}`),
  );
  const startsArr = v.array('starts', intervals.map(() => null));
  const endsArr = v.array('ends', intervals.map(() => null));
  const vars = v.vars();

  const starts = intervals.map(([s]) => s);
  const ends = intervals.map(([, e]) => e);
  startsArr.setAll(starts);
  endsArr.setAll(ends);
  vars.set('rooms', 0).set('e', 0);
  yield v.frame(
    8,
    `Copy each meeting's start into starts and its end into ends. From here on, the ${plural(n, 'meeting')} are only start times and end times.`,
  );

  starts.sort((a, b) => a - b);
  startsArr.setAll(starts);
  yield v.frame(10, 'Sort the starts: rooms are handed out in the order the meetings begin.');

  ends.sort((a, b) => a - b);
  endsArr.setAll(ends);
  yield v.frame(
    11,
    "Sort the ends separately. They no longer line up with their meetings, and they don't need to: to reuse a room you only need to know that some meeting is over, not which one.",
  );

  let rooms = 0;
  let e = 0;
  let explained = false;
  for (let s = 0; s < n; s++) {
    startsArr.pointer('s', s).mark(s, 'active');
    endsArr.pointer('e', e).mark(e, 'compare');
    yield v.frame(
      15,
      `The meeting starting at ${starts[s]} arrives. ends[${e}] = ${ends[e]} is the earliest end that hasn't freed a room for anyone yet.`,
    );

    if (ends[e] <= starts[s]) {
      endsArr.keep(e, 'done').mark(e, 'found');
      startsArr.keep(s, 'done').mark(s, 'active');
      let note = `${ends[e]} ≤ ${starts[s]}: a meeting is over by ${starts[s]}, so its room is free. Reuse it and move e to ${e + 1}; rooms stays ${rooms}.`;
      if (!explained) {
        explained = true;
        note += ' Which meeting ended does not matter, only that one did.';
      }
      e++;
      vars.set('e', e).mark('e', 'active');
      endsArr.pointer('e', e < n ? e : null);
      yield v.frame(16, note);
      continue;
    }

    rooms++;
    startsArr.keep(s, 'done').mark(s, 'active');
    vars.set('rooms', rooms).mark('rooms', 'active');
    yield v.frame(
      18,
      `${ends[e]} > ${starts[s]}: even the earliest unused end is still to come, so every room is busy. Open a new one: rooms = ${rooms}.`,
    );
  }

  startsArr.pointer('s', null);
  endsArr.pointer('e', null).keep(upTo(e), 'done');
  vars.mark('rooms', 'found');
  yield v.frame(
    21,
    `${plural(n, 'meeting')}: ${e} reused a room someone had left, and the other ${rooms} needed a new one. Return rooms = ${rooms}.`,
  );
  return rooms;
};

export default trace;
