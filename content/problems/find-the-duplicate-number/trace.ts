import type { TraceFn } from '@viz';

type Point = { x: number; y: number };

function rhoLayout(nums: number[]): Map<number, Point> {
  const order: number[] = [];
  const seen = new Map<number, number>();
  let node = 0;
  while (!seen.has(node)) {
    seen.set(node, order.length);
    order.push(node);
    node = nums[node];
  }
  const entry = seen.get(node) as number;
  const tail = order.slice(0, entry);
  const loop = order.slice(entry);
  const radius = Math.max(0.9, (loop.length * 1.25) / (2 * Math.PI));
  const pos = new Map<number, Point>();
  loop.forEach((id, k) => {
    const angle = Math.PI - (k * 2 * Math.PI) / loop.length;
    pos.set(id, { x: radius * Math.cos(angle), y: radius * Math.sin(angle) });
  });
  tail.forEach((id, k) => pos.set(id, { x: -radius - (tail.length - k) * 1.1, y: 0 }));
  const rest = nums.map((_, i) => i).filter((i) => !pos.has(i));
  rest.forEach((id, k) => pos.set(id, { x: -radius - tail.length * 1.1 + k * 1.1, y: -radius - 1.2 }));
  return pos;
}

const trace: TraceFn<{ nums: number[] }> = function* ({ nums }, v) {
  const arr = v.array('nums', nums);
  const graph = v.graph('index i → nums[i]', { directed: true });
  const vars = v.vars();
  const pos = rhoLayout(nums);
  nums.forEach((_, i) => graph.node(i, i, pos.get(i)));
  nums.forEach((value, i) => graph.edge(i, value));
  yield v.frame(2, 'Read every index i as a node with one arrow to nums[i]. Values are 1..n, so no arrow ever points back to 0.');

  let slow = 0;
  let fast = 0;
  arr.pointer('slow', slow).pointer('fast', fast);
  graph.pointer('slow', slow).pointer('fast', fast).mark(0, 'active');
  vars.set('slow', slow).set('fast', fast);
  yield v.frame(4, 'slow and fast both start at index 0, the one node nothing leads into');

  do {
    const from = slow;
    slow = nums[slow];
    arr.mark(from, 'active').pointer('slow', slow);
    graph.markEdge(from, slow, 'active').pointer('slow', slow).mark(slow, 'active');
    vars.set('slow', slow).mark('slow', 'active');
    yield v.frame(6, `slow takes one step: nums[${from}] = ${slow}`);

    const start = fast;
    const middle = nums[fast];
    arr.mark(start, 'compare').pointer('fast', middle);
    graph.markEdge(start, middle, 'compare').pointer('fast', middle).mark(middle, 'compare');
    yield v.frame(7, `fast takes two steps. First: nums[${start}] = ${middle}`);

    fast = nums[middle];
    arr.mark(middle, 'compare').pointer('fast', fast);
    graph.markEdge(middle, fast, 'compare').pointer('fast', fast).mark(fast, 'compare').mark(slow, 'active');
    vars.set('fast', fast).mark('fast', 'active');
    yield v.frame(
      7,
      slow === fast
        ? `Second: nums[${middle}] = ${fast}. fast lands on the same node as slow.`
        : `Second: nums[${middle}] = ${fast}. slow is at ${slow}, fast at ${fast}: not equal, so keep going.`,
    );
  } while (slow !== fast);

  graph.mark(slow, 'found');
  arr.mark(slow, 'found');
  yield v.frame(
    8,
    `slow and fast meet at ${slow}. Every node has an arrow out, so the walk from 0 must fall into a loop, and on a loop the faster pointer always catches up.`,
    'insight',
  );

  let finder = 0;
  arr.pointer('finder', finder);
  graph.pointer('finder', finder).mark(finder, 'active').keep(slow, 'compare');
  vars.set('finder', finder).mark('finder', 'active');
  yield v.frame(
    9,
    `Start finder at 0. Stepping finder from 0 and slow from the meeting point at the same speed, both reach the loop's entrance at the same moment.`,
  );

  while (finder !== slow) {
    const f = finder;
    finder = nums[finder];
    arr.mark(f, 'active').pointer('finder', finder);
    graph.markEdge(f, finder, 'active').pointer('finder', finder).mark(finder, 'active');
    vars.set('finder', finder).mark('finder', 'active');
    yield v.frame(11, `finder steps from ${f} to ${finder}`);

    const s = slow;
    slow = nums[slow];
    arr.mark(s, 'compare').pointer('slow', slow);
    graph.markEdge(s, slow, 'compare').pointer('slow', slow).keep(s, null).keep(slow, 'compare').mark(finder, 'active');
    vars.set('slow', slow).mark('slow', 'active');
    yield v.frame(12, finder === slow ? `slow steps from ${s} to ${slow}, the same node as finder` : `slow steps from ${s} to ${slow}. finder is at ${finder}: not there yet.`);
  }

  graph.pointer('fast', null).keep(slow, 'found');
  arr.pointer('fast', null);
  const into = nums.map((value, i) => (value === slow ? i : -1)).filter((i) => i >= 0);
  into.forEach((i) => graph.keepEdge(i, slow, 'found'));
  arr.keep(into, 'found');
  const from = `${into.slice(0, -1).join(', ')} and ${into[into.length - 1]}`;
  yield v.frame(
    10,
    `finder and slow meet at ${slow}, the entrance of the loop. ${into.length} arrows come into it, from indices ${from}, so ${into.length === 2 ? 'both' : 'all'} of them hold ${slow}.`,
  );
  yield v.frame(14, `Return ${slow}`);
  return slow;
};

export default trace;
