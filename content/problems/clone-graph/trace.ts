import type { TraceFn } from '@viz';

const copy = (value: number) => `${value}′`;

const trace: TraceFn<{ node: number[][] }> = function* ({ node }, v) {
  const n = node.length;
  const original = v.graph('original graph');
  const clone = v.graph('clone  (each arrow is one entry in a copy’s neighbors list)', { directed: true });
  const copies = v.map('copies  (original → its copy)');
  const queue = v.queue('queue  (copied, links not built yet)');

  if (n === 0) {
    yield v.frame(3, 'First check whether there is a graph at all');
    yield v.frame(4, 'The input node is null, so there is nothing to copy: return null');
    return [];
  }

  for (let i = 1; i <= n; i++) {
    original.node(i);
    clone.node(i, '').keep(i, 'muted');
  }
  node.forEach((neighbors, i) => neighbors.forEach((to) => original.edge(i + 1, to)));
  yield v.frame(6, 'Faded circles mark where each copy will go. The map will remember which copy belongs to which original.');

  const cloneNeighbors: number[][] = Array.from({ length: n }, () => []);
  const made = new Set<number>([1]);
  const pending: number[] = [1];
  clone.node(1, copy(1)).keep(1, null).mark(1, 'found');
  copies.set(1, copy(1)).mark(1, 'found');
  original.keep(1, 'found');
  queue.push(1);
  yield v.frame(9, `Make ${copy(1)}, the copy of node 1, record 1 → ${copy(1)} and queue node 1 so its links get built later`);

  let labelled = false;
  while (pending.length > 0) {
    const current = pending.shift()!;
    queue.shift();
    original.pointer('current', current).mark(current, 'active');
    clone.pointer('current', current).mark(current, 'active');
    const list = node[current - 1];
    yield v.frame(
      11,
      list.length > 0
        ? `Take ${current} from the queue. ${copy(current)} needs one link for each neighbour of ${current}: ${list.join(', ')}`
        : `Take ${current} from the queue. It has no neighbours, so ${copy(current)} needs no links.`,
    );

    for (const neighbor of list) {
      original.mark(current, 'active').mark(neighbor, 'compare').markEdge(current, neighbor, 'compare');
      if (!made.has(neighbor)) {
        made.add(neighbor);
        pending.push(neighbor);
        queue.push(neighbor);
        clone.node(neighbor, copy(neighbor)).keep(neighbor, null).mark(neighbor, 'found').mark(current, 'active');
        copies.set(neighbor, copy(neighbor)).mark(neighbor, 'found');
        original.keep(neighbor, 'found');
        yield v.frame(15, `${neighbor} has no copy yet: make ${copy(neighbor)}, record ${neighbor} → ${copy(neighbor)} and queue ${neighbor}`);
        original.mark(current, 'active').mark(neighbor, 'compare').markEdge(current, neighbor, 'compare');
        cloneNeighbors[current - 1].push(neighbor);
        clone.edge(current, neighbor).markEdge(current, neighbor, 'active').mark(current, 'active').mark(neighbor, 'compare');
        yield v.frame(17, `Link ${copy(current)} → ${copy(neighbor)}, mirroring the edge ${current} – ${neighbor}`);
      } else {
        cloneNeighbors[current - 1].push(neighbor);
        clone.edge(current, neighbor).markEdge(current, neighbor, 'active').mark(current, 'active').mark(neighbor, 'compare');
        copies.mark(neighbor, 'compare');
        const insight = !labelled;
        labelled = true;
        yield v.frame(
          17,
          insight
            ? `${neighbor} already has a copy, so the map hands back ${copy(neighbor)} and we link ${copy(current)} → ${copy(neighbor)}. A second copy would split the clone in two, and re-copying would send the walk round the cycle forever.`
            : `${neighbor} is already in the map: reuse ${copy(neighbor)} and link ${copy(current)} → ${copy(neighbor)}`,
          insight ? 'insight' : undefined,
        );
      }
    }
    original.keep(current, 'done');
  }

  original.pointer('current', null);
  clone.pointer('current', null).keep(1, 'found');
  yield v.frame(20, `The queue is empty and every link is built. Return ${copy(1)}: the clone has the same shape but shares no node with the original.`);
  return cloneNeighbors;
};

export default trace;
