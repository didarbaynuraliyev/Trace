import type { TraceFn } from '@viz';

const copy = (value: number) => `${value}′`;

const trace: TraceFn<{ node: number[][] }> = function* ({ node }, v) {
  const n = node.length;
  const original = v.graph('original graph');
  const clone = v.graph('clone  (each arrow is one entry in a copy’s neighbors list)', { directed: true });
  const originals = v.array('originals  (searched with indexOf)', []);
  const copies = v.array('copies  (same index as the original)', []);
  const queue = v.queue('queue  (copied, links not built yet)');
  const vars = v.vars();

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
  const list: number[] = [1];
  let comparisons = 0;
  originals.push(1);
  copies.push(copy(1));
  clone.node(1, copy(1)).keep(1, null).mark(1, 'found');
  original.keep(1, 'found');
  queue.push(1);
  vars.set('comparisons', 0);
  yield v.frame(
    11,
    `No hash map this time: two plain lists, where copies[i] is the copy of originals[i]. Make ${copy(1)}, put 1 and ${copy(1)} at index 0 and queue node 1.`,
  );

  const indexOf = (value: number) => {
    const index = list.indexOf(value);
    const cost = index === -1 ? list.length : index + 1;
    comparisons += cost;
    vars.set('comparisons', comparisons).mark('comparisons', 'active');
    for (let i = 0; i < (index === -1 ? list.length : index); i++) originals.mark(i, index === -1 ? 'bad' : 'compare');
    if (index !== -1) originals.mark(index, 'found');
    return { index, cost };
  };

  const cloneNeighbors: number[][] = Array.from({ length: n }, () => []);
  const pending: number[] = [1];
  let explainedScan = false;
  while (pending.length > 0) {
    const current = pending.shift()!;
    queue.shift();
    original.pointer('current', current).mark(current, 'active');
    clone.pointer('current', current).mark(current, 'active');
    const self = indexOf(current);
    originals.pointer('scan', self.index);
    copies.mark(self.index, 'active');
    yield v.frame(
      14,
      `Take ${current} from the queue. Even finding its own copy means scanning originals from the start: ${self.cost} comparison${self.cost === 1 ? '' : 's'} to reach index ${self.index}.`,
    );

    for (const neighbor of node[current - 1]) {
      original.mark(current, 'active').mark(neighbor, 'compare').markEdge(current, neighbor, 'compare');
      const found = indexOf(neighbor);
      let index = found.index;
      if (index === -1) {
        originals.pointer('scan', null);
        yield v.frame(
          16,
          `indexOf(${neighbor}) checks ${found.cost === 1 ? 'the only entry' : `all ${found.cost} entries`} and finds nothing, so ${neighbor} has no copy yet. A miss always costs a full scan.`,
        );
        index = list.length;
        list.push(neighbor);
        pending.push(neighbor);
        queue.push(neighbor);
        originals.push(neighbor).mark(index, 'found');
        copies.push(copy(neighbor)).mark(index, 'found');
        clone.node(neighbor, copy(neighbor)).keep(neighbor, null).mark(neighbor, 'found').mark(current, 'active');
        original.keep(neighbor, 'found').mark(current, 'active');
        yield v.frame(21, `Append ${neighbor} and ${copy(neighbor)} at index ${index}, and queue ${neighbor}`);
        original.mark(current, 'active').mark(neighbor, 'compare').markEdge(current, neighbor, 'compare');
        cloneNeighbors[current - 1].push(neighbor);
        clone.edge(current, neighbor).markEdge(current, neighbor, 'active').mark(current, 'active').mark(neighbor, 'compare');
        copies.mark(index, 'compare');
        yield v.frame(23, `Link ${copy(current)} → ${copy(neighbor)}, mirroring the edge ${current} – ${neighbor}`);
      } else {
        originals.pointer('scan', index);
        copies.mark(index, 'compare');
        cloneNeighbors[current - 1].push(neighbor);
        clone.edge(current, neighbor).markEdge(current, neighbor, 'active').mark(current, 'active').mark(neighbor, 'compare');
        const first: boolean = !explainedScan;
        explainedScan = true;
        yield v.frame(
          23,
          first
            ? `indexOf(${neighbor}) walks the list from index 0 and finds it at index ${index} after ${found.cost} comparison${found.cost === 1 ? '' : 's'}, so link ${copy(current)} → ${copy(neighbor)}. A hash map would answer in one step; this scan grows with the list.`
            : `${neighbor} found at index ${index} after ${found.cost} comparison${found.cost === 1 ? '' : 's'}: link ${copy(current)} → ${copy(neighbor)}`,
        );
      }
    }
    original.keep(current, 'done');
  }

  original.pointer('current', null);
  originals.pointer('scan', null);
  clone.pointer('current', null).keep(1, 'found');
  vars.mark('comparisons', 'active');
  yield v.frame(
    26,
    `Every link is built. Return copies.get(0) = ${copy(1)}, after ${comparisons} comparisons. On a complete graph of 100 nodes that grows to about 5·10⁵, where a hash map needs one lookup per step.`,
  );
  return cloneNeighbors;
};

export default trace;
