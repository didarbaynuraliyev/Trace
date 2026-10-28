import type { TraceFn } from '@viz';

const trace: TraceFn<{ hand: number[]; groupSize: number }> = function* ({ hand, groupSize }, v) {
  const n = hand.length;
  const cards = v.array('hand', hand);
  const vars = v.vars();
  const count = v.map('count  (card → copies left, smallest first)');
  const group = v.array('group being built', []);
  const groups = v.map('groups formed');
  const counts = new Map<number, number>();
  const spots = new Map<number, number[]>();
  let frames = 0;
  const room = () => frames++ < 1500;
  const copies = (k: number) => `${k} cop${k === 1 ? 'y' : 'ies'}`;
  const redraw = () => {
    count.clear();
    [...counts.keys()].sort((a, b) => a - b).forEach((k) => count.set(k, counts.get(k) ?? 0));
  };

  vars.set('groupSize', groupSize);
  if (n % groupSize !== 0) {
    vars.mark('groupSize', 'bad');
    yield v.frame(3, `${n} cards can't be cut into groups of ${groupSize}, because ${n} is not a multiple of ${groupSize}.`);
    yield v.frame(4, 'Return false without even looking at the numbers.', 'aha');
    return false;
  }
  vars.mark('groupSize', 'active');
  yield v.frame(3, `${n} cards make exactly ${n / groupSize} group${n / groupSize === 1 ? '' : 's'} of ${groupSize}, so the sizes work out. Now the numbers have to.`);

  for (let i = 0; i < n; i++) {
    const card = hand[i];
    const isNew = !counts.has(card);
    counts.set(card, (counts.get(card) ?? 0) + 1);
    spots.set(card, [...(spots.get(card) ?? []), i]);
    if (!room()) continue;
    if (isNew) redraw();
    else count.set(card, counts.get(card) ?? 0);
    cards.pointer('i', i).mark(i, 'active');
    count.mark(card, 'active');
    yield v.frame(
      8,
      !isNew
        ? `Another ${card}: ${copies(counts.get(card) ?? 0)} now.`
        : counts.size === 1
          ? `First ${card}. The map is ordered (a TreeMap), so keys always sit sorted by value, not by position in the hand.`
          : `First ${card}: it slots in at its sorted place.`,
    );
  }
  redraw();
  cards.pointer('i', null);

  let formed = 0;
  let labelled = false;
  while (counts.size > 0) {
    const first = Math.min(...counts.keys());
    const last = first + groupSize - 1;
    group.setAll([]);
    if (room()) {
      vars.set('first', first).mark('first', 'active');
      count.mark(first, 'active');
      const label = !labelled ? 'insight' : undefined;
      labelled = true;
      const range = groupSize === 1 ? `just ${first}` : `${first}..${last}`;
      yield v.frame(
        11,
        `The smallest card left is ${first}. Nothing smaller remains to come before it in a run, so ${first} must start a group, and that group can only be ${range}.`,
        label,
      );
    }

    for (let card = first; card <= last; card++) {
      const have = counts.get(card);
      if (have === undefined) {
        group.push(null).mark(group.length - 1, 'bad');
        vars.set('card', card).mark('card', 'bad');
        yield v.frame(
          15,
          `The group starting at ${first} needs a ${card}, but none is left. The ${first} has no other group it could join, so the hand can't be split: return false.`,
          'aha',
        );
        return false;
      }

      const at = (spots.get(card) ?? []).shift() ?? 0;
      if (have === 1) counts.delete(card);
      else counts.set(card, have - 1);
      if (card === last) {
        formed++;
        groups.set(`group ${formed}`, Array.from({ length: groupSize }, (_, k) => first + k));
      }
      if (!room()) continue;

      cards.keep(at, 'done').mark(at, 'active');
      group.push(card).mark(group.length - 1, 'found');
      vars.set('card', card).mark('card', 'active');
      const done = card === last ? ` Group ${formed} is complete.` : '';
      if (card === last) groups.mark(`group ${formed}`, 'found');
      if (have === 1) {
        count.delete(card);
        yield v.frame(18, `Take the last ${card}, so its key leaves the map.${done}`);
      } else {
        count.set(card, have - 1).mark(card, 'active');
        yield v.frame(20, `Take one ${card}: ${copies(have - 1)} left for later groups.${done}`);
      }
    }
  }

  group.setAll([]);
  vars.mark('first', 'found');
  yield v.frame(24, `Every card went into a run of ${groupSize}, and each run was forced by the smallest card left. Return true.`, 'aha');
  return true;
};

export default trace;
