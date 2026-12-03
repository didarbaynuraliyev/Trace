import type { ArrayHandle, Frame, SeqHandle, TraceFn, VarsHandle, Viz } from '@viz';

interface Booking {
  name: string;
  start: number;
  end: number;
  fee: number;
}

interface Context {
  v: Viz;
  bookings: Booking[];
  list: ArrayHandle;
  memoArr: ArrayHandle;
  calls: SeqHandle;
  vars: VarsHandle;
  memo: number[];
  count: { calls: number };
}

const letter = (k: number) => (k < 26 ? String.fromCharCode(65 + k) : `#${k}`);
const show = (b: Booking) => `${b.name} [${b.start},${b.end}) ${b.fee}`;

function firstStartingFrom(bookings: Booking[], time: number): number {
  let lo = 0;
  let hi = bookings.length;
  while (lo < hi) {
    const mid = (lo + hi) >>> 1;
    if (bookings[mid].start < time) lo = mid + 1;
    else hi = mid;
  }
  return lo;
}

function* best(ctx: Context, i: number): Generator<Frame, number, void> {
  const { v, bookings, list, memoArr, calls, vars, memo } = ctx;
  const n = bookings.length;
  ctx.count.calls++;
  vars.set('calls', ctx.count.calls);
  if (i === n) {
    calls.push(`best(${i})`);
    yield v.frame(24, `best(${n}): past the last booking nothing is left, so it earns 0.`);
    calls.pop();
    return 0;
  }
  if (memo[i] >= 0) {
    memoArr.mark(i, 'found');
    list.mark(i, 'found');
    calls.push(`best(${i})`);
    yield v.frame(27, `best(${i}) was solved before: read ${memo[i]} from the memo instead of recursing again.`);
    calls.pop();
    return memo[i];
  }

  calls.push(`best(${i})`);
  const booking = bookings[i];
  list.pointer('i', i).mark(i, 'active');
  yield v.frame(
    29,
    `best(${i}): the most from bookings ${i}..${n - 1} in start order. First option: skip ${booking.name} and ask best(${i + 1}).`,
  );
  const skip = yield* best(ctx, i + 1);

  const next = firstStartingFrom(bookings, booking.end);
  list.pointer('i', i).mark(i, 'active');
  if (next < n) list.mark(next, 'compare');
  vars.set('skip', skip);
  yield v.frame(
    30,
    next < n
      ? `Back in best(${i}). To take ${booking.name}, binary search for the first booking starting at ${booking.end} or later: index ${next}.`
      : `Back in best(${i}). To take ${booking.name}, binary search for a booking starting at ${booking.end} or later: there is none, index ${next}.`,
  );
  const after = yield* best(ctx, next);

  const take = booking.fee + after;
  memo[i] = Math.max(skip, take);
  memoArr.set(i, memo[i]).mark(i, 'active');
  list.pointer('i', i).mark(i, take > skip ? 'found' : 'muted');
  vars.set('skip', skip).set('take', take).mark(take > skip ? 'take' : 'skip', 'found');
  yield v.frame(
    31,
    `best(${i}) = max(skip ${skip}, take ${booking.fee} + ${after} = ${take}) = ${memo[i]}. Store it so no one solves it twice.`,
  );
  calls.pop();
  return memo[i];
}

const trace: TraceFn<{ start: number[]; end: number[]; fee: number[] }> = function* ({ start, end, fee }, v) {
  const n = start.length;
  const bookings: Booking[] = start.map((s, k) => ({ name: letter(k), start: s, end: end[k], fee: fee[k] }));
  const list = v.array('bookings', bookings.map(show));
  const memoArr = v.array('memo[i]  (most from bookings i.. in start order)', bookings.map(() => null));
  const vars = v.vars();
  const calls = v.stack('call stack');
  vars.set('calls', 0);
  yield v.frame(10, `${n} request${n === 1 ? '' : 's'}, named by input position.`);

  bookings.sort((a, b) => a.start - b.start);
  list.setAll(bookings.map(show));
  yield v.frame(12, 'Sort by start. Taking booking i means the next one must start at or after its end, and those form a suffix.');

  const ctx: Context = { v, bookings, list, memoArr, calls, vars, memo: new Array<number>(n).fill(-1), count: { calls: 0 } };
  yield v.frame(19, 'memo holds -1 for "not solved yet". Start with best(0), the answer for every booking.');
  const answer = yield* best(ctx, 0);

  list.pointer('i', null);
  memoArr.mark(0, 'found');
  yield v.frame(
    19,
    `The answer is ${answer}, after ${ctx.count.calls} calls. Without the memo the repeated calls would multiply; with it each best(i) is worked out once.`,
  );
  return answer;
};

export default trace;
