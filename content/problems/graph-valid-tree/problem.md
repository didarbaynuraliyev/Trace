You are given `n` nodes labelled `0` to `n - 1` and a list of undirected edges, where `edges[i] = [a, b]` joins nodes `a` and `b`.

Return `true` if these edges make the nodes into one valid **tree**, and `false` otherwise. A tree is connected (every node can reach every other node along the edges) and contains no cycle.

### Constraints

- `1 ≤ n ≤ 10⁵`
- `0 ≤ edges.length ≤ 2·10⁵`
- `0 ≤ a, b < n` and `a ≠ b`
- No edge appears twice, in either direction.
