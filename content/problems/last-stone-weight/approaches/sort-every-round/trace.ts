import type { Frame, TraceFn } from '@viz';

const LIMIT = 1500;

const trace: TraceFn<{ stones: number[] }> = function* ({ stones }, v) {
  const pile = v.array('pile', [...stones]);
  const vars = v.vars();

  const arr = [...stones];
  let sorts = 0;
  let sortedItems = 0;
  let frames = 0;

  const emit = function* (line: number, note: string): Generator<Frame, void, void> {
    if (frames < LIMIT) {
      frames++;
      yield v.frame(line, note);
    }
  };

  vars.set('rounds sorted', 0).set('elements sorted', 0);
  yield* emit(4, `Copy all ${arr.length} stone${arr.length === 1 ? '' : 's'} into pile`);

  while (arr.length > 1) {
    arr.sort((a, b) => a - b);
    sorts++;
    sortedItems += arr.length;
    pile.setAll([...arr]);
    for (let i = 0; i < arr.length - 2; i++) pile.mark(i, 'bad');
    pile.mark([arr.length - 2, arr.length - 1], 'active');
    vars
      .set('rounds sorted', sorts)
      .set('elements sorted', sortedItems)
      .mark('elements sorted', sorts > 1 ? 'bad' : 'active');
    yield* emit(
      8,
      `Round ${sorts}: re-sort all ${arr.length} stones (${arr.join(', ')}) just to expose the two heaviest at the end`,
    );

    const heaviest = arr.pop()!;
    const second = arr.pop()!;
    pile.setAll([...arr]);
    vars.set('heaviest', heaviest).set('second', second);

    if (heaviest !== second) {
      const diff = heaviest - second;
      arr.push(diff);
      pile.setAll([...arr]).mark(arr.length - 1, 'active');
      yield* emit(
        12,
        `Smash ${heaviest} and ${second} → leftover ${diff} appended at the end, forcing another full sort next round`,
      );
    } else {
      yield* emit(10, `Smash ${heaviest} and ${second} → equal weights destroy each other`);
    }
  }

  const ans = arr.length === 0 ? 0 : arr[0];
  if (arr.length === 1) pile.mark(0, 'found').keep(0, 'found');
  if (sorts > 1) vars.mark('elements sorted', 'bad');
  yield v.frame(
    15,
    `Return ${ans} (${sorts} full sort${sorts === 1 ? '' : 's'} touched ${sortedItems} elements total; O(n² log n) in general)`,
  );
  return ans;
};

export default trace;
