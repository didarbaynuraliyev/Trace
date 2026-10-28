import type { Frame, TraceFn } from '@viz';

const LIMIT = 1500;

const trace: TraceFn<{ numCourses: number; prerequisites: number[][] }> = function* ({ numCourses, prerequisites }, v) {
  const graph = v.graph('prerequisite graph  (b → a: finishing b counts towards a)', { directed: true });
  const ready = v.queue('ready  (every prerequisite already placed)');
  const order = v.array('order', new Array<null>(numCourses).fill(null));
  let frames = 0;
  function* show(line: number, note: string, label?: string): Generator<Frame, void, void> {
    if (frames >= LIMIT) return;
    frames++;
    yield v.frame(line, note, label);
  }

  const unlocks: number[][] = Array.from({ length: numCourses }, () => []);
  const indegree = new Array<number>(numCourses).fill(0);
  for (let i = 0; i < numCourses; i++) graph.node(i).badge(i, 'needs 0');
  yield* show(7, `${numCourses} course${numCourses === 1 ? '' : 's'}. Each badge will count the prerequisites a course still waits for.`);

  for (const [a, b] of prerequisites) {
    unlocks[b].push(a);
    indegree[a]++;
    graph.edge(b, a).markEdge(b, a, 'active').badge(a, `needs ${indegree[a]}`).mark(a, 'active').mark(b, 'compare');
    yield* show(10, `${a} needs ${b} first: draw ${b} → ${a}, and ${a} now waits for ${indegree[a]} course${indegree[a] > 1 ? 's' : ''}`);
  }

  for (let i = 0; i < numCourses; i++) {
    if (indegree[i] === 0) {
      ready.push(i);
      graph.keep(i, 'compare');
    }
  }
  yield* show(
    15,
    ready.length > 0
      ? `${ready.values.join(', ')} ${ready.length === 1 ? 'needs' : 'need'} nothing, so ${ready.length === 1 ? 'it can' : 'they can'} be placed right away. ${ready.length === 1 ? 'Queue it.' : 'Queue them in index order.'}`
      : 'Every course needs something, so nothing can be placed first. There must be a cycle.',
  );

  let taken = 0;
  let labelled = false;
  while (ready.length > 0) {
    const course = ready.shift() as number;
    order.set(taken, course).pointer('taken', taken + 1 < numCourses ? taken + 1 : null).mark(taken, 'found');
    taken++;
    graph.keep(course, 'done').mark(course, 'active').pointer('course', course).badge(course, `#${taken}`);
    const opens = unlocks[course].length;
    yield* show(
      22,
      `Take ${course} from the front of the queue and write it at position ${taken - 1}: everything it needs is already placed. ${
        opens > 0 ? `It counts towards ${opens} course${opens > 1 ? 's' : ''}.` : 'Nothing depends on it.'
      }`,
    );
    for (const next of unlocks[course]) {
      indegree[next]--;
      graph.badge(next, `needs ${indegree[next]}`).markEdge(course, next, 'found').keepEdge(course, next, 'done').mark(next, 'compare');
      if (indegree[next] === 0) {
        ready.push(next);
        graph.keep(next, 'compare');
        const insight: boolean = !labelled;
        labelled = true;
        yield* show(
          25,
          insight
            ? `${course} was the last thing ${next} waited for. ${next} can only reach the queue now, after all of its prerequisites are in the order, so the order stays valid.`
            : `${next} has nothing left to wait for, so it joins the back of the queue`,
          insight ? 'insight' : undefined,
        );
      } else {
        yield* show(24, `${next} still waits for ${indegree[next]} more`);
      }
    }
  }

  graph.pointer('course', null);
  order.pointer('taken', null);
  const ok = taken === numCourses;
  const stuck: number[] = [];
  for (let i = 0; i < numCourses; i++) if (indegree[i] > 0) stuck.push(i);
  graph.keep(stuck, 'bad');
  yield v.frame(
    29,
    ok
      ? `All ${numCourses} courses were placed, so the order is complete. Return it.`
      : `The queue ran dry after ${taken} of ${numCourses} courses. ${stuck.join(', ')} never got down to zero: each sits on a cycle or waits for something that does. No complete order exists, so return an empty array.`,
  );
  return ok ? [...order.values] : [];
};

export default trace;
