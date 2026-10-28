A graph has `n` nodes labelled `0` to `n - 1`. Each entry `edges[i] = [a, b]` is an undirected edge between nodes `a` and `b`.

A **connected component** is a largest possible group of nodes in which every node can reach every other node by following edges. A node with no edges is a component on its own.

Return the number of connected components in the graph.

### Constraints

- `1 ≤ n ≤ 10⁵`
- `0 ≤ edges.length ≤ 2·10⁵`
- `0 ≤ a, b < n` and `a ≠ b`
- No edge appears twice, in either direction.
