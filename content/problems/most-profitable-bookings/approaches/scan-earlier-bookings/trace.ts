import type { TraceFn } from '@viz';

interface Booking {
  name: string;
  start: number;
  end: number;
  fee: number;
}

const letter = (k: number) => (k < 26 ? String.fromCharCode(65 + k) : `#${k}`);
const show = (b: Booking) => `${b.name} [${b.start},${b.end}) ${b.fee}`;

const trace: TraceFn<{ start: number[]; end: number[]; fee: number[] }> = function* ({ start, end, fee }, v) {
  const n = start.length;
  const bookings: Booking[] = start.map((s, k) => ({ name: letter(k), start: s, end: end[k], fee: fee[k] }));
  const list = v.array('bookings', bookings.map(show));
  const table = v.array('bestEndingWith[i]  (best plan whose last booking is i)', bookings.map(() => null));
  const vars = v.vars();
  vars.set('checks', 0);
  yield v.frame(6, `${n} request${n === 1 ? '' : 's'}, named by input position.`);

  bookings.sort((a, b) => a.end - b.end);
  list.setAll(bookings.map(show));
  yield v.frame(8, 'Sort by end, so every booking that can come before booking i sits somewhere to its left.');

  const bestEndingWith: number[] = [];
  let answer = 0;
  let checks = 0;
  vars.set('answer', 0);
  for (let i = 0; i < n; i++) {
    const booking = bookings[i];
    let before = 0;
    list.pointer('i', i).mark(i, 'active');
    vars.set('before', 0);
    yield v.frame(
      12,
      i === 0
        ? `${booking.name} is first in end order, so there is nothing to its left to check.`
        : `${booking.name} starts at ${booking.start}. Check all ${i} booking${i === 1 ? '' : 's'} to its left for the best plan it can extend.`,
    );
    for (let j = 0; j < i; j++) {
      const other = bookings[j];
      const fits = other.end <= booking.start;
      checks++;
      if (fits) before = Math.max(before, bestEndingWith[j]);
      list.pointer('j', j).mark(i, 'active').mark(j, fits ? 'compare' : 'bad');
      table.mark(j, fits ? 'compare' : 'bad');
      vars.set('checks', checks).set('before', before).mark('checks', 'bad');
      yield v.frame(
        14,
        fits
          ? `${other.name} ends at ${other.end} ≤ ${booking.start}, so its plan (${bestEndingWith[j]}) can be extended: before = ${before}.`
          : `${other.name} ends at ${other.end} > ${booking.start}: it overlaps ${booking.name}. A wasted check.`,
      );
    }
    list.pointer('j', null);
    bestEndingWith.push(before + booking.fee);
    answer = Math.max(answer, bestEndingWith[i]);
    table.set(i, bestEndingWith[i]).mark(i, 'active');
    vars.set('answer', answer).mark('answer', 'found');
    yield v.frame(
      18,
      `bestEndingWith[${i}] = ${before} + ${booking.fee} = ${bestEndingWith[i]}, and the best so far is ${answer}.`,
    );
    list.keep(i, 'done');
  }

  list.pointer('i', null);
  vars.mark('checks', 'bad');
  yield v.frame(
    21,
    `The answer is ${answer}, after ${checks} check${checks === 1 ? '' : 's'}: every pair of bookings, n·(n − 1)/2, about 2·10¹⁰ at n = 2·10⁵.`,
  );
  return answer;
};

export default trace;
