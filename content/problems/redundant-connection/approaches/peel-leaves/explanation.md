## How it works

1. Build `neighbors` for every node and count `degree[x]`, the number of edges at `x`.
2. Queue every node with degree 1 in `leaves`. A cycle enters and leaves each of its nodes, so a node held by a single edge can't be on it.
3. Take leaves from the queue. Set the leaf's degree to 0 (peeled) and lower the degree of its one remaining neighbour. If that neighbour drops to 1, it is now a leaf too: queue it.
4. When the queue is empty, the nodes with degree above 0 are exactly the cycle, because the graph has only one. Scan `edges` from the back and return the first edge whose two ends both survived: it is the last cycle edge in the list.

This is Kahn's topological peeling from Course Schedule, adapted to an undirected graph: degree 1 plays the role of in-degree 0.

## Complexity

- **Time:** O(n). Each node is peeled at most once, each list is read once, and the final scan reads each edge once.
- **Space:** O(n) for the lists (every edge stored at both ends), `degree` and the queue.

## Compared with the best approach

A tie. It is strictly linear, while union-find is O(n·α(n)), but α(n) stays below 5 for any input you could store, so the two grow the same way. Union-find stays the best because it works straight off the edge list with two `int` arrays and stops at the first edge that closes the cycle. Peeling must build lists that hold every edge twice, peel the whole graph even when the cycle closes early, and then read the edges a second time. Peeling is the better choice when you also want every node on the cycle, which it leaves standing for free.
