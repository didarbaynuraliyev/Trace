## How it works

1. If `edges.length != n - 1`, return `false`.
2. Build `neighbors`, an adjacency list that stores every edge at both ends.
3. Run a BFS from node 0 with a `seen` array and count the nodes it reaches in `reached`.
4. Return `reached == n`. With exactly `n − 1` edges, the graph is a tree if and only if it is connected: a cycle would waste an edge, and then `n − 1` edges could no longer join all `n` nodes.

## Complexity

- **Time:** O(n + e). Each list is read once, and after the count check `e = n − 1`, so this is linear in `n`.
- **Space:** O(n + e) for the lists, the `seen` array and the queue, which is O(n) because `e = n − 1`.

## Compared with the best approach

A tie. Both are linear: union-find's α(n) factor is below 5 for any input that fits in memory. Union-find stays the best because it works straight off the edge list with two `int` arrays, while the BFS first has to build a list for every node and store each edge twice before it can start. Union-find also stops at the first edge that closes a cycle and can take the edges one at a time as they arrive. The BFS is just as good if you already have an adjacency list, and it is the more familiar tool in an interview.
