import type { TraceFn } from '@viz';

const FRAME_BUDGET = 1500;
const CELL_BUDGET = 40_000_000;
const frameBudget = (cells: number) => Math.max(200, Math.min(FRAME_BUDGET, Math.floor(CELL_BUDGET / Math.max(1, cells))));

const trace: TraceFn<{ s: string }> = function* ({ s }, v) {
  const n = s.length;
  const chars = v.array('s', s.split(''), { style: 'chars' });
  const vars = v.vars();
  const opensView = v.stack('opens  (indices of unmatched "(")');
  const starsView = v.stack('stars  (indices of unused "*")');
  const opens: number[] = [];
  const stars: number[] = [];
  let budget = frameBudget(4 * n);
  const live = () => budget-- > 0;
  let peak = 0;
  const count = () => {
    peak = Math.max(peak, opens.length + stars.length);
    vars.set('indices stored', opens.length + stars.length).set('most stored', peak);
  };

  count();
  yield v.frame(
    4,
    "Remember positions, not just counts: one stack for '(' still waiting to be closed, one for stars not used yet. A star's position decides what it can do: it can only close a '(' that comes before it.",
  );

  for (let i = 0; i < n; i++) {
    const c = s[i];
    if (c === '(') {
      opens.push(i);
      opensView.push(i);
      count();
      if (live()) {
        chars.pointer('i', i).mark(i, 'active');
        opensView.mark(opensView.length - 1, 'active');
        yield v.frame(8, `'(' at ${i} waits for a later ')' or star to close it: push ${i} onto opens.`);
      }
    } else if (c === '*') {
      stars.push(i);
      starsView.push(i);
      count();
      if (live()) {
        chars.pointer('i', i).mark(i, 'active');
        starsView.mark(starsView.length - 1, 'active');
        yield v.frame(10, `Don't decide what the star at ${i} means yet. Push ${i} onto stars and keep it for later.`);
      }
    } else if (opens.length > 0) {
      const j = opens[opens.length - 1];
      if (live()) {
        chars.pointer('i', i).mark(i, 'active').mark(j, 'compare');
        opensView.mark(opensView.length - 1, 'compare');
        yield v.frame(
          11,
          `')' at ${i} can close a real '('. The one at ${j} is the most recent, so use it${stars.length > 0 ? ' and save the stars, which can still be read any way later' : ''}.`,
        );
      }
      opens.pop();
      opensView.pop();
      chars.keep(j, 'done').keep(i, 'done');
      count();
      if (live()) {
        chars.pointer('i', i);
        yield v.frame(12, `Pop ${j}: the brackets at ${j} and ${i} are a pair.`);
      }
    } else if (stars.length > 0) {
      const j = stars[stars.length - 1];
      stars.pop();
      starsView.pop();
      chars.keep(j, 'done').keep(i, 'done');
      count();
      if (live()) {
        chars.pointer('i', i).mark(i, 'active').mark(j, 'found');
        yield v.frame(14, `')' at ${i} has no '(' to close, so the star at ${j} becomes '(' for it. Pop ${j} from stars.`);
      }
    } else {
      chars.pointer('i', i).keep(i, 'bad');
      vars.mark('indices stored', 'bad');
      yield v.frame(
        16,
        `')' at ${i} has nothing before it left to close: no '(' and no star. No reading can fix that: return false.${budget < 0 ? ' The animation skipped some steps.' : ''}`,
      );
      return false;
    }
  }

  chars.pointer('i', null);
  if (live()) {
    yield v.frame(
      19,
      opens.length === 0
        ? `Every ')' found a partner, and no '(' is left waiting, so the leftover stars can simply be read as nothing.`
        : stars.length === 0
          ? `Every ')' found a partner, but ${opens.length} '(' still wait${opens.length === 1 ? 's' : ''}, and no star is left to close ${opens.length === 1 ? 'it' : 'them'}.`
          : `Every ')' found a partner, but ${opens.length} '(' still wait${opens.length === 1 ? 's' : ''}. Each needs a star after it, read as ')'. Match the latest '(' with the latest star.`,
    );
  }

  while (opens.length > 0 && stars.length > 0) {
    const o = opens.pop() as number;
    const t = stars.pop() as number;
    opensView.pop();
    starsView.pop();
    count();
    if (o > t) {
      chars.keep(o, 'bad').keep(t, 'bad');
      yield v.frame(
        21,
        `The '(' at ${o} comes after the star at ${t}, so that star can't close it, and every other star left is even further left. Return false.${budget < 0 ? ' The animation skipped some steps.' : ''}`,
      );
      return false;
    }
    chars.keep(o, 'done').keep(t, 'done');
    if (live()) {
      chars.mark(o, 'compare').mark(t, 'found');
      yield v.frame(20, `The '(' at ${o} comes before the star at ${t}, so read that star as ')' and close it.`);
    }
  }

  const answer = opens.length === 0;
  if (!answer) for (const o of opens) chars.keep(o, 'bad');
  vars.mark('most stored', 'active');
  yield v.frame(
    24,
    `${budget < 0 ? 'The animation skipped some steps. ' : ''}${
      answer
        ? `No '(' is left open, so the string can be balanced: return true.`
        : `${opens.length} '(' ${opens.length === 1 ? 'has' : 'have'} no star after ${opens.length === 1 ? 'it' : 'them'} to close ${opens.length === 1 ? 'it' : 'them'}: return false.`
    } At most ${peak} ind${peak === 1 ? 'ex was' : 'ices were'} stored at once, up to n = 100 at the limit, while the best approach keeps two counters.`,
  );
  return answer;
};

export default trace;
