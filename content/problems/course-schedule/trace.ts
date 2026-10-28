import type { TraceFn } from '@viz';

const trace: TraceFn<{ numCourses: number; prerequisites: number[][] }> = function* ({ numCourses, prerequisites }, v) {
  const graph = v.graph('prerequisite graph  (b → a means b unlocks a)', { directed: true });
  const ready = v.queue('ready  (indegree 0)');
  const vars = v.vars();
  const unlocks: number[][] = Array.from({ length: numCourses }, () => []);
  const indegree = new Array<number>(numCourses).fill(0);

  for (let i = 0; i < numCourses; i++) graph.node(i).badge(i, 'in 0');
  yield v.frame(3, `${numCourses} courses, no prerequisites recorded yet`);

  for (const [a, b] of prerequisites) {
    unlocks[b].push(a);
    indegree[a]++;
    graph.edge(b, a).markEdge(b, a, 'active').badge(a, `in ${indegree[a]}`).mark(a, 'active');
    yield v.frame(10, `${b} must come before ${a}, so ${a} now waits on ${indegree[a]} course${indegree[a] > 1 ? 's' : ''}`);
  }

  for (let i = 0; i < numCourses; i++) {
    if (indegree[i] === 0) {
      ready.push(i);
      graph.keep(i, 'compare');
    }
  }
  yield v.frame(15, `Courses with no prerequisites can start right away: ${ready.values.join(', ') || 'none'}`);

  let taken = 0;
  let labelled = false;
  vars.set('taken', 0);
  while (ready.length > 0) {
    const course = ready.shift() as number;
    taken++;
    graph.keep(course, 'done').mark(course, 'active').pointer('course', course);
    vars.set('taken', taken).mark('taken', 'active');
    yield v.frame(21, `Take course ${course} (${taken} taken so far)`);
    for (const next of unlocks[course]) {
      indegree[next]--;
      graph.badge(next, `in ${indegree[next]}`).markEdge(course, next, 'found').keepEdge(course, next, 'done').mark(next, 'compare');
      if (indegree[next] === 0) {
        ready.push(next);
        graph.keep(next, 'compare');
        const insight = !labelled;
        labelled = true;
        yield v.frame(24, `${next} has no prerequisites left, so it joins the queue`, insight ? 'insight' : undefined);
      } else {
        yield v.frame(23, `${next} still waits on ${indegree[next]} more`);
      }
    }
  }
  graph.pointer('course', null);
  const ok = taken === numCourses;
  for (let i = 0; i < numCourses; i++) if (indegree[i] > 0) graph.keep(i, 'bad');
  yield v.frame(28, ok ? `All ${numCourses} courses were taken: no cycle` : `Only ${taken} of ${numCourses} courses were taken. The red ones wait on each other in a cycle.`);
  return ok;
};

export default trace;
