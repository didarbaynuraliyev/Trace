import type { TraceFn } from '@viz';

interface Input {
  locked: boolean[];
  coins: number[];
  keys: number[][];
  inside: number[][];
  start: number[];
}

const COINS = 0;
const LOCK = 1;
const CRATE = 2;
const KEY = 3;

const trace: TraceFn<Input> = function* ({ locked, coins, keys, inside, start }, v) {
  const n = coins.length;
  const grid = v.grid(
    'crates',
    [coins, locked.map((l) => (l ? 'locked' : 'open')), coins.map(() => ''), coins.map(() => '')],
    { rowLabels: ['coins', 'lock', 'have crate', 'have key'], colLabels: coins.map((_, i) => String(i)) },
  );
  const ready = v.queue('ready  (held and openable)');
  const vars = v.vars();
  const haveCrate = new Array<boolean>(n).fill(false);
  const haveKey = new Array<boolean>(n).fill(false);
  const queued = new Array<boolean>(n).fill(false);
  const queue: number[] = [];
  let labelled = false;

  const offer = (crate: number): { queued: boolean; why: string; insight: boolean } => {
    if (queued[crate]) return { queued: false, why: `crate ${crate} is already queued or opened`, insight: false };
    if (!haveCrate[crate]) return { queued: false, why: `you don't hold crate ${crate} yet, so this waits`, insight: false };
    if (locked[crate] && !haveKey[crate]) {
      return { queued: false, why: `crate ${crate} is locked and its key hasn't turned up, so it waits`, insight: false };
    }
    queued[crate] = true;
    queue.push(crate);
    ready.push(crate);
    grid.mark(CRATE, crate, 'found');
    const second = locked[crate];
    if (second) grid.mark(KEY, crate, 'found');
    const insight: boolean = !labelled && second;
    labelled ||= insight;
    return {
      queued: true,
      why: second
        ? `you now hold crate ${crate} and its key, so it joins the queue right away. No rescan needed`
        : `crate ${crate} is unlocked and in hand, so it joins the queue`,
      insight,
    };
  };

  vars.set('total', 0);
  yield v.frame(
    13,
    `${n} crate${n === 1 ? '' : 's'}. A crate can be opened once two things are true: you hold it, and it is open or you hold its key.`,
  );

  for (const crate of start) {
    haveCrate[crate] = true;
    grid.set(CRATE, crate, 'yes').mark(CRATE, crate, 'active');
    const result = offer(crate);
    yield v.frame(16, `You start with crate ${crate}: ${result.why}.`, result.insight ? 'insight' : undefined);
  }
  if (start.length === 0) yield v.frame(16, 'You start with no crates at all.');

  let total = 0;
  while (queue.length > 0) {
    const crate = queue.shift() as number;
    ready.shift();
    total += coins[crate];
    for (const row of [COINS, LOCK, CRATE, KEY]) grid.keep(row, crate, 'done');
    grid.mark(COINS, crate, 'found').pointer('open', 0, crate);
    vars.set('total', total).mark('total', 'found');
    yield v.frame(
      21,
      `Open crate ${crate}: +${coins[crate]} coin${coins[crate] === 1 ? '' : 's'}, total ${total}.${
        keys[crate].length + inside[crate].length === 0 ? ' It holds no keys and no crates.' : ''
      }`,
    );
    for (const key of keys[crate]) {
      haveKey[key] = true;
      grid.set(KEY, key, 'yes').mark(KEY, key, 'active');
      const result = offer(key);
      yield v.frame(24, `Crate ${crate} holds the key to crate ${key}: ${result.why}.`, result.insight ? 'insight' : undefined);
    }
    for (const inner of inside[crate]) {
      haveCrate[inner] = true;
      grid.set(CRATE, inner, 'yes').mark(CRATE, inner, 'active');
      const result = offer(inner);
      yield v.frame(28, `Crate ${inner} comes out of crate ${crate}: ${result.why}.`, result.insight ? 'insight' : undefined);
    }
  }

  grid.pointer('open', null);
  for (let i = 0; i < n; i++) if (!queued[i]) grid.mark(LOCK, i, 'bad');
  vars.mark('total', 'found');
  const shut = queued.filter((q) => !q).length;
  yield v.frame(
    31,
    `Nothing is left to open, so the answer is ${total}.${shut > 0 ? ` ${shut} crate${shut === 1 ? '' : 's'} stayed shut: never held, or never unlocked.` : ' Every crate was opened.'}`,
  );
  return total;
};

export default trace;
