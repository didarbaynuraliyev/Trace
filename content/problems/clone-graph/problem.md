You are given one node of a connected, undirected graph. Each `Node` has an integer `val` and a list `neighbors` of the nodes it is joined to.

Return a **deep copy** of the whole graph: a brand-new node for every original node, wired together exactly like the originals, with each copy's `neighbors` listed in the same order as its original's. The copy must not reuse a single node from the input. The node you return is the copy of `node`.

The tests describe a graph as an adjacency list: entry `i` (counting from 1) lists the neighbours of the node whose value is `i`, and the given node is always the one with value 1. An empty list means `node` is `null`, in which case return `null`.

### Constraints

- `0 ≤ number of nodes ≤ 100`
- Node values are `1, 2, …, n` and are all different.
- No edge joins a node to itself, and no edge appears twice.
- The graph is connected, so every node can be reached from `node`.
