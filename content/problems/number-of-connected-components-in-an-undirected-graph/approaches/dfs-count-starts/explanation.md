## How it works

1. Build `neighbors`, an adjacency list that stores every edge at both ends.
2. Walk the nodes in order. A node that no search has `seen` yet starts a new component: increment `components` and call `explore(node)`.
3. `explore` marks the node seen and recurses into every unseen neighbour, so one call marks a whole component.
4. Return `components`, the number of searches started.

Building the lists first is what keeps this linear. Finding a node's neighbours by scanning the whole edge list instead would cost O(e) per node, O(n · e) in all.

## Complexity

- **Time:** O(n + e). Every node is explored once and every list is read once.
- **Space:** O(n + e) for the lists, which hold every edge twice, plus a call stack as deep as the longest path the search follows: up to 10⁵ calls.

## Compared with the best approach

A tie on time: both are linear, since union-find's α(n) factor is below 5 for any input that fits in memory. Union-find stays the best because it needs only two `int` arrays, O(n), while the DFS stores all 2·e list entries, O(n + e), before it can start, and recurses as deep as a long path. Union-find can also take the edges one at a time as they arrive. The DFS is just as good when the graph already comes as an adjacency list, and it is the more familiar tool in an interview.
