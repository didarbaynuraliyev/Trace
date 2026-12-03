import type { GridHandle, Mark, TraceFn, Viz } from '@viz';

interface Booking {
  name: string;
  start: number;
  end: number;
  fee: number;
}

const letter = (k: number) => (k < 26 ? String.fromCharCode(65 + k) : `#${k}`);
const show = (b: Booking) => `${b.name} [${b.start},${b.end}) ${b.fee}`;

function timeline(bookings: Booking[], v: Viz) {
  const lo = Math.min(...bookings.map((b) => b.start));
  const hi = Math.max(...bookings.map((b) => b.end));
  if (bookings.length > 12 || hi - lo > 24) return null;
  const cols = Array.from({ length: hi - lo }, (_, k) => lo + k);
  const grid: GridHandle = v.grid(
    'timeline  (column t is the time from t to t + 1)',
    bookings.map(() => cols.map(() => '')),
    { rowLabels: bookings.map((_, k) => String(k)), colLabels: cols.map(String) },
  );
  const span = (b: Booking) => cols.flatMap((t, c) => (b.start <= t && t < b.end ? [c] : []));
  return {
    paint(order: Booking[]) {
      order.forEach((b, row) => cols.forEach((t, c) => grid.set(row, c, b.start <= t && t < b.end ? b.name : '')));
    },
    mark(row: number, b: Booking, mark: Mark) {
      for (const c of span(b)) grid.mark(row, c, mark);
    },
  };
}

const trace: TraceFn<{ start: number[]; end: number[]; fee: number[] }> = function* ({ start, end, fee }, v) {
  const n = start.length;
  const bookings: Booking[] = start.map((s, k) => ({ name: letter(k), start: s, end: end[k], fee: fee[k] }));
  const list = v.array('bookings', bookings.map(show));
  const line = timeline(bookings, v);
  const endsArr = v.array('ends  (sorted)', bookings.map(() => null));
  const best = v.array('best[i]  (most fee from the first i bookings)', Array.from({ length: n + 1 }, () => null));
  const vars = v.vars();

  line?.paint(bookings);
  yield v.frame(6, `${n} request${n === 1 ? '' : 's'}, named by input position. Each one is [start, end) and its fee.`);

  bookings.sort((a, b) => a.end - b.end);
  list.setAll(bookings.map(show));
  line?.paint(bookings);
  yield v.frame(
    8,
    'Sort by end. Now the bookings that are over by any time t always form a prefix of the list, and a prefix can be found by binary search.',
  );

  const ends = bookings.map((b) => b.end);
  endsArr.setAll(ends);
  yield v.frame(11, 'Copy the sorted end times into their own array for the binary search.');

  const table: number[] = [0];
  best.set(0, 0);
  yield v.frame(13, 'best[i] is the most you can earn using only the first i bookings of this order. With none of them, 0.');

  let labelled = false;
  for (let i = 1; i <= n; i++) {
    const booking = bookings[i - 1];
    list.pointer('i - 1', i - 1).mark(i - 1, 'active');
    line?.mark(i - 1, booking, 'active');
    vars.set('time', booking.start);
    yield v.frame(
      15,
      `${booking.name} runs [${booking.start}, ${booking.end}) and pays ${booking.fee}. Skip it, or take it after the best plan of the bookings that are over by ${booking.start}.`,
    );

    let lo = 0;
    let hi = n;
    while (lo < hi) {
      const mid = (lo + hi) >>> 1;
      const fits = ends[mid] <= booking.start;
      endsArr.pointer('lo', lo).pointer('hi', hi < n ? hi : null).pointer('mid', mid).range(lo, hi - 1);
      endsArr.mark(mid, fits ? 'found' : 'bad');
      yield v.frame(
        27,
        fits
          ? `ends[${mid}] = ${ends[mid]} ≤ ${booking.start}: that booking is over in time, so the prefix reaches past ${mid}.`
          : `ends[${mid}] = ${ends[mid]} > ${booking.start}: still running at ${booking.start}, so the prefix stops before ${mid}.`,
      );
      if (fits) lo = mid + 1;
      else hi = mid;
    }
    const fitting = lo;
    endsArr.pointer('lo', null).pointer('hi', null).pointer('mid', null).range(null);
    for (let k = 0; k < fitting; k++) {
      endsArr.mark(k, 'compare');
      line?.mark(k, bookings[k], 'compare');
    }
    line?.mark(i - 1, booking, 'active');
    vars.set('fitting', fitting);
    yield v.frame(
      16,
      fitting === 0
        ? `No booking is over by ${booking.start}, so nothing can come before ${booking.name}: fitting = 0.`
        : fitting === 1
          ? `fitting = 1: only the first booking is over by ${booking.start}, so it can come before ${booking.name}.`
          : `fitting = ${fitting}: the first ${fitting} bookings are over by ${booking.start}, so any of them can come before ${booking.name}.`,
    );

    const skip = table[i - 1];
    const take = table[fitting] + booking.fee;
    table.push(Math.max(skip, take));
    best.set(i, table[i]).mark(i, 'active').mark(i - 1, 'compare').mark(fitting, 'compare');
    vars.set('skip', skip).set('take', take).mark(take > skip ? 'take' : 'skip', 'found');
    const insight: boolean = !labelled && fitting > 0;
    labelled ||= insight;
    yield v.frame(
      17,
      `best[${i}] = max(skip: best[${i - 1}] = ${skip}, take: best[${fitting}] + ${booking.fee} = ${take}) = ${table[i]}.${
        take > skip ? ` Taking ${booking.name} wins.` : take === skip ? ' A tie.' : ` Skipping ${booking.name} is better.`
      }`,
      insight ? 'insight' : undefined,
    );
    list.keep(i - 1, 'done');
  }

  list.pointer('i - 1', null);
  best.mark(n, 'found');
  yield v.frame(19, `best[${n}] covers every booking: the largest total fee is ${table[n]}.`);
  return table[n];
};

export default trace;
