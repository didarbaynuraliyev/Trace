import type { Frame, TraceFn } from '@viz';

const LIMIT = 1500;

const trace: TraceFn<{ nums: number[] }> = function* ({ nums }, v) {
  const arr = v.array('nums', nums);
  const table = v.array('reachable[sum]  (can some of the numbers so far add up to sum?)', []);
  const vars = v.vars();
  let shown = 0;
  let labelled = false;
  const step = function* (line: number, note: string, label?: string): Generator<Frame, void, void> {
    if (shown >= LIMIT) return;
    shown++;
    yield v.frame(line, note, label);
  };

  const total = nums.reduce((acc, x) => acc + x, 0);
  vars.set('total', total).mark('total', 'active');
  yield* step(7, `The numbers add up to ${total}. Two equal groups would each need half of that.`);
  if (total % 2 !== 0) {
    vars.mark('total', 'bad');
    yield* step(8, `${total} is odd, so it can't be split into two equal whole halves: return false.`);
    return false;
  }

  const target = total / 2;
  const reachable = new Array<boolean>(target + 1).fill(false);
  reachable[0] = true;
  table.setAll(reachable.map((b) => (b ? 'T' : 'F'))).keep(0, 'found').mark(0, 'active');
  vars.set('target', target);
  yield* step(12, `target = ${target}. If some group of numbers adds up to ${target}, the rest adds up to ${target} too. reachable[0] = T because taking no numbers gives 0.`);

  for (let idx = 0; idx < nums.length; idx++) {
    const x = nums[idx];
    const before = [...reachable];
    arr.pointer('x', idx).mark(idx, 'active');
    vars.set('x', x);
    table.pointer('sum', null);
    yield* step(
      14,
      x > target
        ? `x = ${x} is larger than ${target}, so it can't be part of a group that sums to ${target}. Nothing to sweep.`
        : idx === 0
          ? `Add x = ${x}. Sweep sum from ${target} down to ${x}. Going downward means reachable[sum − ${x}] still describes only the numbers before this one, so ${x} is used at most once.`
          : `Add x = ${x}: every sum s that was reachable before also makes s + ${x} reachable. Sweep sum from ${target} down to ${x}.`,
    );

    for (let sum = target; sum >= x; sum--) {
      const rest = sum - x;
      table.pointer('sum', sum).mark(sum, 'active').mark(rest, 'compare');
      vars.set('sum', sum);
      if (reachable[rest]) {
        if (reachable[sum]) {
          yield* step(16, `reachable[${rest}] = T, so ${rest} + ${x} = ${sum} works, but ${sum} was already reachable without this ${x}.`);
        } else {
          reachable[sum] = true;
          table.set(sum, 'T').keep(sum, 'found').mark(sum, 'found');
          const insight: boolean = !labelled && rest > 0;
          labelled ||= insight;
          yield* step(
            16,
            rest === 0
              ? `${x} on its own makes ${sum}: reachable[${sum}] = T.`
              : `reachable[${rest}] = T: a group that adds up to ${rest}, plus this ${x}, makes ${sum}. reachable[${sum}] = T.`,
            insight ? 'insight' : undefined,
          );
        }
      } else {
        const twice = rest - x >= 0 && before[rest - x] && !before[rest];
        yield* step(
          15,
          twice
            ? `reachable[${rest}] is still F. An upward sweep would already have set it using this same ${x}, and ${sum} would count ${x} twice.`
            : `reachable[${rest}] = F: no group adds up to ${rest}, so ${x} can't complete ${sum}.`,
        );
      }
    }
    arr.keep(idx, 'done');
  }

  if (shown >= LIMIT) v.frame(null, '');
  arr.pointer('x', null);
  table.pointer('sum', target).mark(target, reachable[target] ? 'found' : 'bad');
  yield v.frame(
    20,
    reachable[target]
      ? `reachable[${target}] = T: some group adds up to ${target}, and the remaining numbers add up to the other ${target}. Return true.`
      : `reachable[${target}] = F: no group adds up to exactly ${target}, so an equal split is impossible. Return false.`,
  );
  return reachable[target];
};

export default trace;
