import type { TraceFn } from '@viz';

const FRAME_BUDGET = 1500;
const CELL_BUDGET = 40_000_000;
const frameBudget = (cells: number) => Math.max(200, Math.min(FRAME_BUDGET, Math.floor(CELL_BUDGET / Math.max(1, cells))));
const cardsOf = (k: number) => `${k} card${k === 1 ? '' : 's'}`;
const span = (lo: number, hi: number) => Array.from({ length: Math.max(0, hi - lo + 1) }, (_, k) => lo + k);

const trace: TraceFn<{ hand: number[]; groupSize: number }> = function* ({ hand, groupSize }, v) {
  const n = hand.length;
  const handArr = v.array('hand', hand);
  const list = v.array('cards  (an ArrayList in hand order, one entry per card)', []);
  const vars = v.vars();
  const group = v.array('group being built', []);
  let budget = frameBudget(2 * n + groupSize);
  const live = () => budget-- > 0;
  let scanned = 0;
  let shifted = 0;
  const fmt = (x: number) => x.toLocaleString('en-US');
  const steps = () => `${fmt(scanned + shifted)} list step${scanned + shifted === 1 ? '' : 's'} (${fmt(scanned)} read, ${fmt(shifted)} shifted)`;

  vars.set('groupSize', groupSize);
  if (n % groupSize !== 0) {
    vars.mark('groupSize', 'bad');
    yield v.frame(3, `${n} cards can't be cut into groups of ${groupSize}, because ${n} is not a multiple of ${groupSize}.`);
    yield v.frame(4, 'Return false without even looking at the numbers.');
    return false;
  }
  vars.mark('groupSize', 'active');
  yield v.frame(3, `${n} cards make exactly ${n / groupSize} group${n / groupSize === 1 ? '' : 's'} of ${groupSize}, so the sizes work out. Now the numbers have to.`);

  const cards = [...hand];
  const origin = hand.map((_, i) => i);
  list.setAll(cards);
  vars.set('cards read', 0).set('cards shifted', 0);
  yield v.frame(
    8,
    'Copy the hand into an ArrayList. It runs the same greedy as the TreeMap version (the smallest card left must start a run), but every question now goes to this plain list.',
  );

  let explainedShift = false;
  let groupsStarted = 0;
  while (cards.length > 0) {
    const m = cards.length;
    let firstAt = 0;
    for (let k = 1; k < m; k++) if (cards[k] < cards[firstAt]) firstAt = k;
    const first = cards[firstAt];
    scanned += m;
    groupsStarted++;
    vars.set('first', first).set('cards read', scanned);
    group.setAll([]);
    if (live()) {
      list.setAll(cards).mark(span(0, m - 1), 'compare').mark(firstAt, 'active');
      vars.mark('first', 'active').mark('cards read', 'active');
      const range = groupSize === 1 ? `just ${first}` : `${first}..${first + groupSize - 1}`;
      yield v.frame(
        11,
        groupsStarted === 1
          ? `Collections.min reads all ${cardsOf(m)} to find the smallest, ${first}. It must start a group, so the group is ${range}. A TreeMap would hand over its first key without reading the rest.`
          : `Collections.min reads ${m === 1 ? 'the 1 card left' : `all ${m} cards left`} again to find the smallest, ${first}, so the next group is ${range}.`,
      );
    }

    for (let card = first; card < first + groupSize; card++) {
      const size = cards.length;
      const at = cards.indexOf(card);
      vars.set('card', card);
      if (at < 0) {
        scanned += size;
        vars.set('cards read', scanned);
        list.setAll(cards).mark(span(0, size - 1), 'compare');
        group.push(null).mark(group.length - 1, 'bad');
        vars.mark('card', 'bad');
        yield v.frame(
          13,
          `remove(${card}) reads ${size === 1 ? 'the only card left' : `all ${size} cards left`} and finds no ${card}, so it returns false. The group starting at ${first} can't be completed.`,
        );
        yield v.frame(
          14,
          `${budget < 0 ? 'The animation skipped some steps, but the counters are exact. ' : ''}Return false, after ${steps()}. The TreeMap version stops at the same missing card, paying O(log n) per card on the way.`,
        );
        return false;
      }
      const behind = size - 1 - at;
      scanned += at + 1;
      shifted += behind;
      vars.set('cards read', scanned).set('cards shifted', shifted);
      group.push(card);
      handArr.keep(origin[at], 'done');
      if (live()) {
        handArr.mark(origin[at], 'active');
        list.setAll(cards).mark(span(0, at - 1), 'compare').mark(at, 'active').mark(span(at + 1, size - 1), 'bad');
        group.mark(group.length - 1, 'found');
        vars.mark('card', 'active').mark('cards read', 'active');
        if (behind > 0) vars.mark('cards shifted', 'bad');
        const read = at === 0 ? `finds ${card} at index 0` : `reads ${cardsOf(at + 1)} to find ${card} at index ${at}`;
        let note = behind > 0
          ? `remove(${card}) ${read}, then shifts the ${behind === 1 ? 'card' : `${behind} cards`} behind it (red) one place left.`
          : `remove(${card}) ${read}. It is the last entry, so nothing has to shift.`;
        if (behind > 0 && !explainedShift) {
          explainedShift = true;
          note += ' The TreeMap would just lower a count.';
        }
        if (card === first + groupSize - 1) note += groupSize === 1 ? ` The group of just ${card} is complete.` : ` The group ${first}..${card} is complete.`;
        yield v.frame(13, note);
      }
      cards.splice(at, 1);
      origin.splice(at, 1);
    }
  }

  list.setAll([]);
  group.setAll([]);
  vars.mark('cards read', 'active').mark('cards shifted', 'bad');
  yield v.frame(
    18,
    `${budget < 0 ? 'The animation skipped some steps, but the counters are exact. ' : ''}The list is empty, so every card found its run: return true. That took ${steps()}, where the TreeMap pays O(log n) per card. On the stress test, 2·10⁵ cards need about 2.5·10¹⁰ list steps.`,
  );
  return true;
};

export default trace;
