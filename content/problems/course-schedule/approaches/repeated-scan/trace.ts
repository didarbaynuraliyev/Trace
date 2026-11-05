import type { Frame, TraceFn } from '@viz';

const LIMIT = 1500;
const plural = (count: number, word: string) => `${count} ${word}${count === 1 ? '' : 's'}`;
const listOf = (items: number[]) => (items.length === 1 ? String(items[0]) : `${items.slice(0, -1).join(', ')} and ${items[items.length - 1]}`);

const trace: TraceFn<{ numCourses: number; prerequisites: number[][] }> = function* ({ numCourses, prerequisites }, v) {
  const graph = v.graph('prerequisite graph  (b → a means b unlocks a)', { directed: true });
  const pairs = v.array('prerequisites  (b → a, all re-read every round)', prerequisites.map(([a, b]) => `${b}→${a}`));
  const vars = v.vars();
  let frames = 0;
  function* show(line: number, note: string, label?: string): Generator<Frame, void, void> {
    if (frames >= LIMIT) return;
    frames++;
    yield v.frame(line, note, label);
  }

  for (let i = 0; i < numCourses; i++) graph.node(i);
  for (const [a, b] of prerequisites) graph.edge(b, a);
  const total = prerequisites.length;
  const taken = new Array<boolean>(numCourses).fill(false);
  const waiting = new Array<boolean>(numCourses).fill(false);
  const blockedBefore: (boolean | null)[] = prerequisites.map(() => null);
  let checks = 0;
  vars.set('round', 0).set('pair checks', 0);
  yield* show(
    4,
    `No adjacency lists and no counts. Each round re-reads all ${plural(total, 'pair')} to find the courses that still wait, then takes one free course.`,
  );

  for (let round = 0; round < numCourses; round++) {
    waiting.fill(false);
    for (let i = 0; i < numCourses; i++) if (!taken[i]) graph.badge(i, null);
    pairs.pointer('p', null);
    vars.set('round', round).mark('round', 'active');
    yield* show(
      6,
      round === 0
        ? 'Round 0: no course is marked as waiting yet. Read every pair to find out which ones are blocked.'
        : `Round ${round}: forget last round's answers and clear every waiting flag, so all ${plural(total, 'pair')} must be read again.`,
    );

    for (let j = 0; j < total; j++) {
      const [a, b] = prerequisites[j];
      checks++;
      const blocks = !taken[b];
      const repeat = blockedBefore[j] === blocks;
      blockedBefore[j] = blocks;
      pairs.pointer('p', j).mark(j, repeat ? 'bad' : 'active');
      vars.set('pair checks', checks);
      const again = repeat ? ' Same answer as last round, so this check was wasted.' : '';
      if (blocks) {
        waiting[a] = true;
        graph.badge(a, 'waits').mark(a, 'active').mark(b, 'compare').markEdge(b, a, 'active');
        yield* show(9, `${a} needs ${b}, and ${b} isn't taken yet, so ${a} has to wait.${again}`);
      } else {
        graph.mark(b, 'compare').markEdge(b, a, 'done');
        yield* show(8, `${b} is already taken, so this pair doesn't block ${a}.${again}`);
      }
    }
    pairs.pointer('p', null);

    let free = -1;
    const skippedTaken: number[] = [];
    const skippedWaiting: number[] = [];
    for (let course = 0; course < numCourses; course++) {
      if (!taken[course] && !waiting[course]) {
        free = course;
        break;
      }
      (taken[course] ? skippedTaken : skippedWaiting).push(course);
    }
    const parts: string[] = [];
    if (skippedTaken.length > 0) parts.push(skippedTaken.length > 8 ? `${skippedTaken.length} courses are taken` : `${listOf(skippedTaken)} ${skippedTaken.length === 1 ? 'is' : 'are'} taken`);
    if (skippedWaiting.length > 0) parts.push(skippedWaiting.length > 8 ? `${skippedWaiting.length} courses wait` : `${listOf(skippedWaiting)} ${skippedWaiting.length === 1 ? 'waits' : 'wait'}`);
    const reasons = parts.length === 0 ? '' : `Scanning from 0: ${parts.join(', ')}. `;

    if (free === -1) {
      const stuck: number[] = [];
      for (let i = 0; i < numCourses; i++) if (!taken[i]) stuck.push(i);
      graph.keep(stuck, 'bad');
      vars.set('free', -1).mark('free', 'bad');
      yield* show(19, `${reasons}No course is free: every course left waits on another course that isn't taken either.`);
      vars.mark('pair checks', 'active');
      yield v.frame(
        20,
        `${frames >= LIMIT ? 'The animation skipped the later steps, which repeat the same pattern. ' : ''}${stuck.length > 8 ? `${stuck.length} courses` : listOf(stuck)} can never start: each sits on a cycle or waits for a course that does. Return false, after ${checks} pair checks.`,
      );
      return false;
    }

    vars.set('free', free).mark('free', 'found');
    graph.mark(free, 'found');
    yield* show(15, `${reasons}${free} is the first course that is neither taken nor waiting, so it can be taken now.`);
    taken[free] = true;
    graph.keep(free, 'done').badge(free, `#${round + 1}`);
    const left = numCourses - round - 1;
    yield* show(
      22,
      left === 0
        ? `Take ${free}. That was the last course.`
        : `Take ${free}. ${plural(left, 'course')} left, and each one costs another full pass over all ${plural(total, 'pair')}.`,
    );
  }

  vars.mark('pair checks', 'active');
  yield v.frame(
    24,
    `${frames >= LIMIT ? 'The animation skipped the later steps, which repeat the same pattern. ' : ''}All ${plural(numCourses, 'course')} taken after ${checks} pair checks: ${numCourses} rounds × ${total} pairs. Kahn's algorithm reads each pair once. A chain of 10⁵ courses with 2·10⁵ pairs takes 10⁵ rounds here: 2·10¹⁰ checks.`,
  );
  return true;
};

export default trace;
