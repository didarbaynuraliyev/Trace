import type { Frame, TraceFn } from '@viz';

const LIMIT = 1500;
const VISITING = 1;
const DONE = 2;
const listOf = (items: number[]) => (items.length === 1 ? String(items[0]) : `${items.slice(0, -1).join(', ')} and ${items[items.length - 1]}`);

const trace: TraceFn<{ numCourses: number; prerequisites: number[][] }> = function* ({ numCourses, prerequisites }, v) {
  const graph = v.graph('prerequisite graph  (b → a means b unlocks a)', { directed: true });
  const calls = v.stack('call stack  (the current path)');
  let frames = 0;
  function* show(line: number, note: string, label?: string): Generator<Frame, void, void> {
    if (frames >= LIMIT) return;
    frames++;
    yield v.frame(line, note, label);
  }

  const unlocks: number[][] = Array.from({ length: numCourses }, () => []);
  for (let i = 0; i < numCourses; i++) graph.node(i);
  yield* show(
    8,
    `${numCourses} course${numCourses === 1 ? '' : 's'}. Build the same "b unlocks a" lists as Kahn's algorithm, but walk them depth-first instead of counting prerequisites.`,
  );
  for (const [a, b] of prerequisites) {
    unlocks[b].push(a);
    graph.edge(b, a).markEdge(b, a, 'active').mark(b, 'compare').mark(a, 'active');
    yield* show(13, `${a} needs ${b}, so add ${a} to the list of courses ${b} unlocks.`);
  }

  const state = new Array<number>(numCourses).fill(0);
  const path: number[] = [];
  let skipShown = false;

  function* hasCycle(course: number, from: number | null): Generator<Frame, boolean, void> {
    calls.push(`hasCycle(${course})`);
    const top = calls.length - 1;
    graph.pointer('course', course).mark(course, 'active');
    if (from !== null) graph.markEdge(from, course, 'active');

    if (state[course] === VISITING) {
      const cycle = path.slice(path.indexOf(course));
      graph.keep(cycle, 'bad');
      for (let i = 0; i < cycle.length; i++) graph.keepEdge(cycle[i], i + 1 < cycle.length ? cycle[i + 1] : course, 'bad');
      calls.mark(top, 'bad');
      yield* show(
        26,
        `${course} is still visiting: it is on the current path ${[...cycle, course].join(' → ')}. The arrows led back to it, so these courses wait on each other in a cycle.`,
      );
      calls.pop();
      return true;
    }
    if (state[course] === DONE) {
      graph.mark(course, 'done');
      calls.mark(top, 'found');
      const why = skipShown ? '' : ' This is why DONE needs its own colour: reaching a finished course again is not a cycle.';
      skipShown = true;
      yield* show(
        29,
        from === null
          ? `${course} is already done: an earlier search checked everything it unlocks and found no cycle.${why}`
          : `${course} is already done: everything it unlocks was checked with no cycle, so don't walk it again.${why}`,
      );
      calls.pop();
      return false;
    }

    state[course] = VISITING;
    path.push(course);
    graph.keep(course, 'compare').badge(course, 'visiting');
    const next = unlocks[course];
    yield* show(
      31,
      next.length === 0
        ? `Mark ${course} as visiting. It unlocks nothing, so there is nothing to follow.`
        : `Mark ${course} as visiting: it stays on the current path until ${listOf(next)} ${next.length === 1 ? 'is' : 'are'} checked.`,
    );

    for (const after of next) {
      const found = yield* hasCycle(after, course);
      graph.pointer('course', course);
      if (found) {
        calls.mark(top, 'bad');
        yield* show(34, `The search below ${course} found a cycle, so pass true up the call stack.`);
        calls.pop();
        return true;
      }
      graph.keepEdge(course, after, 'done');
    }

    state[course] = DONE;
    path.pop();
    graph.keep(course, 'done').badge(course, 'done').mark(course, 'found');
    calls.mark(top, 'found');
    yield* show(
      37,
      next.length === 0
        ? `${course} is done: no cycle can pass through a course that unlocks nothing.`
        : `Everything ${course} unlocks is done with no cycle, so ${course} is done too. Any later visit stops right here.`,
    );
    calls.pop();
    return false;
  }

  for (let course = 0; course < numCourses; course++) {
    const found = yield* hasCycle(course, null);
    if (found) {
      graph.pointer('course', null);
      yield v.frame(18, 'Courses on a cycle can never be started, so return false.');
      return false;
    }
  }
  graph.pointer('course', null);
  yield v.frame(
    21,
    'Every course is done, and no search ever came back to a course that was still visiting. There is no cycle, so every course can be finished.',
  );
  return true;
};

export default trace;
