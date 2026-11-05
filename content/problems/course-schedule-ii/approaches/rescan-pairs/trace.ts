import type { Frame, TraceFn } from '@viz';

const LIMIT = 1500;
const plural = (count: number, word: string) => `${count} ${word}${count === 1 ? '' : 's'}`;
const listOf = (items: readonly unknown[]) => (items.length === 1 ? String(items[0]) : `${items.slice(0, -1).join(', ')} and ${items[items.length - 1]}`);

const trace: TraceFn<{ numCourses: number; prerequisites: number[][] }> = function* ({ numCourses, prerequisites }, v) {
  const graph = v.graph('prerequisite graph  (b → a: finishing b counts towards a)', { directed: true });
  const pairs = v.array('prerequisites  (b → a, re-read for every course taken)', prerequisites.map(([a, b]) => `${b}→${a}`));
  const ready = v.queue('ready  (every prerequisite already placed)');
  const order = v.array('order', new Array<null>(numCourses).fill(null));
  const vars = v.vars();
  let frames = 0;
  function* show(line: number, note: string, label?: string): Generator<Frame, void, void> {
    if (frames >= LIMIT) return;
    frames++;
    yield v.frame(line, note, label);
  }

  const total = prerequisites.length;
  const indegree = new Array<number>(numCourses).fill(0);
  for (let i = 0; i < numCourses; i++) graph.node(i).badge(i, 'needs 0');
  yield* show(
    3,
    `${plural(numCourses, 'course')}. Count each course's prerequisites, but build no lists of what each course unlocks: the pairs list will be searched instead.`,
  );
  for (let j = 0; j < total; j++) {
    const [a, b] = prerequisites[j];
    indegree[a]++;
    graph.edge(b, a).markEdge(b, a, 'active').badge(a, `needs ${indegree[a]}`).mark(a, 'active').mark(b, 'compare');
    pairs.mark(j, 'active');
    yield* show(5, `${a} needs ${b} first, so ${a} now waits for ${plural(indegree[a], 'course')}`);
  }

  for (let i = 0; i < numCourses; i++) {
    if (indegree[i] === 0) {
      ready.push(i);
      graph.keep(i, 'compare');
    }
  }
  yield* show(
    10,
    ready.length > 0
      ? `${listOf(ready.values)} ${ready.length === 1 ? 'needs' : 'need'} nothing, so ${ready.length === 1 ? 'it goes into the queue' : 'they go into the queue in index order'}.`
      : 'Every course needs something, so nothing can be placed first. There must be a cycle.',
  );

  let taken = 0;
  let checks = 0;
  let wasted = 0;
  vars.set('pair checks', 0).set('wasted', 0);
  while (ready.length > 0) {
    const course = ready.shift() as number;
    order.set(taken, course).mark(taken, 'found');
    taken++;
    graph.keep(course, 'done').mark(course, 'active').pointer('course', course).badge(course, `#${taken}`);
    pairs.pointer('p', null);
    yield* show(
      17,
      `Take ${course} and write it at position ${taken - 1}. Which courses does it count towards? There is no list, so read all ${plural(total, 'pair')} to find out.`,
    );

    for (let j = 0; j < total; j++) {
      const [a, b] = prerequisites[j];
      checks++;
      pairs.pointer('p', j);
      vars.set('pair checks', checks);
      if (b !== course) {
        wasted++;
        pairs.mark(j, 'bad');
        graph.markEdge(b, a, 'muted');
        vars.set('wasted', wasted).mark('wasted', 'bad');
        yield* show(19, `${b}→${a} starts at ${b}, not at ${course}: a wasted check.`);
        continue;
      }
      indegree[a]--;
      pairs.mark(j, 'found');
      graph.badge(a, `needs ${indegree[a]}`).markEdge(course, a, 'found').keepEdge(course, a, 'done').mark(a, 'compare');
      if (indegree[a] === 0) {
        ready.push(a);
        graph.keep(a, 'compare');
        yield* show(20, `${course}→${a} counts towards ${a}, and it was the last thing ${a} waited for, so ${a} joins the back of the queue.`);
      } else {
        yield* show(19, `${course}→${a} counts towards ${a}, which still waits for ${indegree[a]} more.`);
      }
    }
  }

  graph.pointer('course', null);
  pairs.pointer('p', null);
  const ok = taken === numCourses;
  const stuck: number[] = [];
  for (let i = 0; i < numCourses; i++) if (indegree[i] > 0) stuck.push(i);
  graph.keep(stuck, 'bad');
  vars.mark('pair checks', 'active');
  const cost = `${checks} pair checks, ${wasted} of them wasted. Kahn's algorithm with lists touches each pair once; with 10⁵ courses and 2·10⁵ pairs this version makes 2·10¹⁰ checks.`;
  yield v.frame(
    24,
    ok
      ? `${frames >= LIMIT ? 'The animation skipped the later steps, which repeat the same pattern. ' : ''}All ${numCourses} courses are placed, so return the order. That took ${cost}`
      : `${frames >= LIMIT ? 'The animation skipped the later steps, which repeat the same pattern. ' : ''}The queue ran dry after ${taken} of ${numCourses} courses: ${stuck.length > 8 ? `${stuck.length} courses` : listOf(stuck)} ${stuck.length === 1 ? 'sits' : 'sit'} on a cycle or wait for a course that does. Return an empty array, after ${cost}`,
  );
  return ok ? [...order.values] : [];
};

export default trace;
