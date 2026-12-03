import type { TraceFn } from '@viz';

interface Input {
  ops: string[];
  args: (number | number[])[][];
}

const trace: TraceFn<Input> = function* ({ ops, args }, v) {
  const tickets = args[0][0] as number[];
  const calls = v.array('calls', ops.map((op, i) => (i === 0 ? 'new' : `${op}(${args[i][0]})`)));
  const bought = v.array('tickets  (bought by each person)', tickets);
  const vars = v.vars();
  const out: (number | null)[] = [null];
  let checks = 0;

  calls.pointer('op', 0).keep(0, 'done');
  vars.set('additions so far', 0);
  yield v.frame(5, 'The constructor only keeps the counts. All the work happens inside holder');

  for (let i = 1; i < ops.length; i++) {
    const ticket = args[i][0] as number;
    calls.pointer('op', i).mark(i, 'active');
    let seen = 0;
    vars.set('ticket', ticket).set('seen', 0).set('person', '-');
    yield v.frame(9, `holder(${ticket}): start from person 0 and count tickets until the count reaches ${ticket}`);
    let found = -1;
    for (let person = 0; person < tickets.length; person++) {
      seen += tickets[person];
      checks++;
      bought.pointer('person', person).mark(person, 'active');
      vars.set('person', person).set('seen', seen).set('additions so far', checks).mark('additions so far', 'bad');
      if (ticket <= seen) {
        bought.mark(person, 'found');
        vars.mark('seen', 'found');
        yield v.frame(13, `${ticket} ≤ ${seen}: person ${person}'s block reaches the ticket, so return ${person}`);
        found = person;
        break;
      }
      bought.mark(person, 'bad');
      yield v.frame(11, `seen = ${seen} < ${ticket}: person ${person} runs out too early, move on`);
    }
    bought.pointer('person', null);
    out.push(found);
    calls.keep(i, 'done');
  }
  yield v.frame(
    null,
    `${ops.length - 1} call${ops.length === 2 ? '' : 's'} needed ${checks} additions, because every call starts again from person 0`,
  );
  return out;
};

export default trace;
