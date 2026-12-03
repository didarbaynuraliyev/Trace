import type { TraceFn } from '@viz';

interface Input {
  ops: string[];
  args: (number | number[])[][];
}

const block = (first: number, last: number) => (first === last ? `ticket ${last}` : `tickets ${first} to ${last}`);

const trace: TraceFn<Input> = function* ({ ops, args }, v) {
  const tickets = args[0][0] as number[];
  const calls = v.array('calls', ops.map((op, i) => (i === 0 ? 'new' : `${op}(${args[i][0]})`)));
  const bought = v.array('tickets  (bought by each person)', tickets);
  const ends = v.array('lastTicket  (last number each person holds)', tickets.map(() => null));
  const vars = v.vars();
  const lastTicket: number[] = [];
  const out: (number | null)[] = [null];

  calls.pointer('op', 0).mark(0, 'active');
  yield v.frame(5, 'Every person owns one block of consecutive numbers. Store where each block ends: a running total');
  let total = 0;
  for (let person = 0; person < tickets.length; person++) {
    total += tickets[person];
    lastTicket.push(total);
    bought.pointer('person', person).mark(person, 'active');
    ends.set(person, total).mark(person, 'found');
    vars.set('total', total);
    yield v.frame(
      9,
      `total += ${tickets[person]} = ${total}, so person ${person} holds ${block(total - tickets[person] + 1, total)}`,
    );
  }
  bought.pointer('person', null);
  calls.keep(0, 'done');
  yield v.frame(
    11,
    'lastTicket only grows, so it is sorted. The holder of a ticket is the first person whose last number is at least that ticket',
    'insight',
  );

  for (let i = 1; i < ops.length; i++) {
    const ticket = args[i][0] as number;
    calls.pointer('op', i).mark(i, 'active');
    let lo = 0;
    let hi = lastTicket.length - 1;
    ends.pointer('lo', lo).pointer('hi', hi).range(lo, hi);
    vars.set('ticket', ticket).set('lo', lo).set('hi', hi).set('mid', '-').set('holder', '-');
    yield v.frame(15, `holder(${ticket}): the answer is one of people ${lo} to ${hi}`);
    while (lo < hi) {
      const mid = lo + Math.floor((hi - lo) / 2);
      ends.pointer('mid', mid).mark(mid, 'compare');
      vars.set('mid', mid).mark('mid', 'active');
      yield v.frame(17, `mid = ${mid}: person ${mid}'s block ends at ${lastTicket[mid]}`);
      if (lastTicket[mid] < ticket) {
        lo = mid + 1;
        ends.pointer('lo', lo).range(lo, hi).mark(mid, 'bad');
        vars.set('lo', lo).mark('lo', 'active');
        yield v.frame(19, `${lastTicket[mid]} < ${ticket}: person ${mid} runs out of numbers before ${ticket}, and so does everyone before them. lo = ${lo}`);
      } else {
        hi = mid;
        ends.pointer('hi', hi).range(lo, hi).mark(mid, 'found');
        vars.set('hi', hi).mark('hi', 'active');
        yield v.frame(21, `${lastTicket[mid]} ≥ ${ticket}: person ${mid}'s block reaches ${ticket}, so the holder is person ${mid} or someone earlier. hi = ${mid}`);
      }
    }
    const first = lo === 0 ? 1 : lastTicket[lo - 1] + 1;
    ends.pointer('mid', null).pointer('hi', null).range(null).mark(lo, 'found');
    bought.mark(lo, 'found');
    vars.set('holder', lo).mark('holder', 'found');
    out.push(lo);
    yield v.frame(24, `lo = hi = ${lo}: person ${lo} holds ${block(first, lastTicket[lo])}, which includes ${ticket}`);
    ends.pointer('lo', null);
    calls.keep(i, 'done');
  }
  return out;
};

export default trace;
