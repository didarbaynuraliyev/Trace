## Intuition

Every node hears the signal along its fastest route from `k`, so the answer is the largest shortest-path distance from `k`, or `-1` if some node has no route at all. That is a single-source shortest path problem with non-negative weights.

Picture the signal as a wave: nodes hear it in order of their arrival time. If you always handle the earliest pending arrival next, the first time you handle a node, its time is final. Any other route would have to leave from an arrival that is no earlier, and adding a non-negative link can't make it earlier.

## Brute force: Bellman-Ford

Relax every link over and over: whenever `dist[u] + w < dist[v]`, lower `dist[v]`. After `V - 1` rounds every shortest path has been found. That costs **O(V · E)**: with 2·10⁴ nodes and 2·10⁵ links, up to 4·10⁹ relaxations. A long chain whose links are listed backwards forces nearly all of those rounds, because each round only moves the signal one link further.

## Dijkstra with a min-heap

1. Group the links by their starting node. Set `dist[k] = 0` and every other entry to ∞.
2. Push `(k, 0)` into a min-heap ordered by time.
3. Pop the earliest entry `(node, time)`. If `time > dist[node]`, a faster route already settled this node: skip the stale entry.
4. Otherwise the node is settled at `time`. Count it and record `time` as the latest arrival so far; pops come out in non-decreasing order, so the last settled node has the largest time.
5. For every link `node → next` with length `w`: if `time + w < dist[next]`, store the better time and push `(next, time + w)`.
6. When the heap is empty, return the latest time if all `n` nodes were settled, otherwise `-1`.

In the first example node 3 is first heard about at time 4 over the direct link, but the route through node 2 arrives at 3. Both entries sit in the heap and `3@3` comes out first. When `3@4` is popped later it is stale and ignored.

## Complexity

- **Time:** O(V + E log E). Every link pushes at most one entry, and each push or pop costs O(log E).
- **Space:** O(V + E) for the adjacency lists, the distances and the heap.

## Pitfalls

- **Settle on pop, not on push.** A node's first discovered time can still be beaten by a longer chain of shorter links.
- **Skip stale entries.** Without the `time > dist[node]` check you would expand the same node several times.
- **Nodes are 1-based.** Size the arrays `n + 1`, or subtract one everywhere.
- **Unreachable nodes** never enter the heap, so count the settled nodes (or scan `dist` for ∞) before returning.
