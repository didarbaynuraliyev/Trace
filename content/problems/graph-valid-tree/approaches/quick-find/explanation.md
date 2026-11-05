## How it works

1. If `edges.length != n - 1`, return `false`, exactly as in the best approach.
2. Give every node a label, `group[i] = i`. Two nodes are connected exactly when their labels match.
3. For each edge `[a, b]`, read `keep = group[a]` and `gone = group[b]`. If they are equal, `a` and `b` were already connected, so the edge closes a cycle: return `false`.
4. Otherwise merge the groups: scan all `n` labels and change every `gone` to `keep`.
5. If every edge merged two groups, return `true`.

## Complexity

- **Time:** O(n²). Checking an edge is two array reads, but every merge scans all `n` labels, and a tree has `n − 1` merges: about 10¹⁰ label checks for a path of 10⁵ nodes.
- **Space:** O(n) for `group`.

## Compared with the best approach

Quick-find makes "are these two connected?" as cheap as possible and pays for it on every merge, because nothing records which nodes carry a label, so finding them means reading every label. Union-find flips the trade: a merge is one pointer change, and path compression with union by rank keeps the later finds almost free. Quick-find is still a fine choice for a few hundred nodes, or when there are far more connectivity questions than merges.
