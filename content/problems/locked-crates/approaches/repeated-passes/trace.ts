import type { TraceFn } from '@viz';

interface Input {
  locked: boolean[];
  coins: number[];
  keys: number[][];
  inside: number[][];
  start: number[];
}

const trace: TraceFn<Input> = function* ({ locked, coins, keys, inside, start }, v) {
  const n = coins.length;
  const heldArr = v.array('held  (crates in hand, in the order they arrived)', []);
  const keySet = v.set('keys in hand');
  const vars = v.vars();
  const haveKey = new Array<boolean>(n).fill(false);
  const opened = new Array<boolean>(n).fill(false);
  const held: number[] = [];
  const label = (crate: number) => `${crate}${locked[crate] ? ' locked' : ''} · ${coins[crate]}`;

  for (const crate of start) {
    held.push(crate);
    heldArr.push(label(crate));
  }
  let total = 0;
  let pass = 0;
  let checks = 0;
  vars.set('pass', 0).set('checks', 0).set('total', 0);
  yield v.frame(8, `Start with ${held.length === 0 ? 'no crates' : `crates ${held.join(', ')}`}. Each pass walks the whole list and opens whatever it can.`);

  let progress = true;
  while (progress) {
    progress = false;
    pass++;
    let openedThisPass = 0;
    vars.set('pass', pass).mark('pass', 'active');
    yield v.frame(13, `Pass ${pass} starts at the front of the list.`);
    for (let i = 0; i < held.length; i++) {
      const crate = held[i];
      checks++;
      vars.set('checks', checks);
      heldArr.pointer('i', i);
      if (opened[crate] || (locked[crate] && !haveKey[crate])) {
        heldArr.mark(i, 'bad');
        vars.mark('checks', 'bad');
        yield v.frame(
          16,
          opened[crate]
            ? `Crate ${crate} was opened in an earlier pass, but the pass still looks at it.`
            : `Crate ${crate} is locked and its key isn't in hand: skip it and hope a later pass can open it.`,
        );
        continue;
      }
      opened[crate] = true;
      total += coins[crate];
      openedThisPass++;
      heldArr.keep(i, 'done').mark(i, 'found');
      vars.set('total', total).mark('total', 'found');
      yield v.frame(20, `Open crate ${crate}: +${coins[crate]}, total ${total}.`);
      if (keys[crate].length > 0) {
        for (const key of keys[crate]) {
          haveKey[key] = true;
          keySet.add(key).mark(key, 'active');
        }
        yield v.frame(22, `Take the key${keys[crate].length === 1 ? '' : 's'} to crate${keys[crate].length === 1 ? '' : 's'} ${keys[crate].join(', ')}.`);
      }
      if (inside[crate].length > 0) {
        for (const inner of inside[crate]) {
          held.push(inner);
          heldArr.push(label(inner)).mark(heldArr.length - 1, 'active');
        }
        yield v.frame(25, `Add crate${inside[crate].length === 1 ? '' : 's'} ${inside[crate].join(', ')} to the end of the list.`);
      }
      progress = true;
    }
    heldArr.pointer('i', null);
    vars.mark('checks', 'bad');
    yield v.frame(
      12,
      progress
        ? `Pass ${pass} opened ${openedThisPass} crate${openedThisPass === 1 ? '' : 's'}. Something changed, so the whole list is checked again.`
        : `Pass ${pass} opened nothing, so stop. That pass was pure waste: it only proved nothing else can open.`,
    );
  }

  vars.mark('total', 'found').mark('checks', 'bad');
  yield v.frame(
    30,
    `The answer is ${total}, after ${pass} passes and ${checks} checks. If every pass opens just one crate, that is about n² checks: 10¹⁰ at n = 10⁵.`,
  );
  return total;
};

export default trace;
