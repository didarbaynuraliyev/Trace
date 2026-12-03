import type { ArrayHandle, TraceFn } from '@viz';

interface Input {
  ops: string[];
  args: (number | number[])[][];
}

const DRAW_LIMIT = 400;
const HEAP_BYTES = 2 ** 30;

const gigabytes = (bytes: number) => `${(bytes / 2 ** 30).toFixed(1)} GB`;

const trace: TraceFn<Input> = function* ({ ops, args }, v) {
  const tickets = args[0][0] as number[];
  const calls = v.array('calls', ops.map((op, i) => (i === 0 ? 'new' : `${op}(${args[i][0]})`)));
  const bought = v.array('tickets  (bought by each person)', tickets);
  const vars = v.vars();
  const out: (number | null)[] = [null];

  calls.pointer('op', 0).mark(0, 'active');
  const total = tickets.reduce((sum, count) => sum + count, 0);
  vars.set('total', total);
  yield v.frame(7, `Count every ticket sold: ${total}. The plan is to write down the owner of each one`);

  const bytes = 4 * total + 16;
  vars.set('owner cells', total).set('memory', `${bytes.toLocaleString('en-US')} bytes`).mark('memory', 'bad');
  if (bytes > HEAP_BYTES) {
    yield v.frame(9, `new int[${total}] needs ${gigabytes(bytes)}, more than the judge's 1 GB heap`);
    throw new Error(`the owner array needs ${gigabytes(bytes)}, more than the judge's 1 GB heap, so Java throws OutOfMemoryError here`);
  }
  const drawn = total <= DRAW_LIMIT;
  const owner: ArrayHandle | null = drawn ? v.array('owner  (index = ticket − 1)', new Array(total).fill(null)) : null;
  yield v.frame(
    9,
    drawn
      ? `Allocate one int per ticket: ${total} cells, 4 bytes each. Memory grows with the tickets, not with the people`
      : `Allocate one int per ticket: ${total.toLocaleString('en-US')} cells, too many to draw. Memory grows with the tickets, not with the people`,
  );

  const starts: number[] = [];
  let next = 0;
  for (let person = 0; person < tickets.length; person++) {
    starts.push(next);
    bought.pointer('person', person).mark(person, 'active');
    if (owner) {
      for (let k = next; k < next + tickets[person]; k++) owner.set(k, person);
      owner.range(next, next + tickets[person] - 1);
    }
    vars.set('next', next);
    yield v.frame(12, `Write ${person} into the ${tickets[person]} cell${tickets[person] === 1 ? '' : 's'} for tickets ${next + 1} to ${next + tickets[person]}`);
    next += tickets[person];
  }
  bought.pointer('person', null);
  owner?.range(null);
  calls.keep(0, 'done');

  for (let i = 1; i < ops.length; i++) {
    const ticket = args[i][0] as number;
    calls.pointer('op', i).mark(i, 'active');
    const person = owner ? (owner.get(ticket - 1) as number) : ownerOf(starts, ticket - 1);
    owner?.pointer('ticket − 1', ticket - 1).mark(ticket - 1, 'found');
    bought.mark(person, 'found');
    vars.set('ticket', ticket).set('holder', person).mark('holder', 'found');
    yield v.frame(18, `holder(${ticket}) is one read: owner[${ticket - 1}] = ${person}. Fast, but paid for with ${total} cells`);
    out.push(person);
    calls.keep(i, 'done');
  }
  return out;
};

function ownerOf(starts: number[], index: number): number {
  let lo = 0;
  let hi = starts.length - 1;
  while (lo < hi) {
    const mid = Math.ceil((lo + hi) / 2);
    if (starts[mid] <= index) lo = mid;
    else hi = mid - 1;
  }
  return lo;
}

export default trace;
