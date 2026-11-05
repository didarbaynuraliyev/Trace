## How it works

1. Give every node a label, `group[i] = i`, and start with `components = n`. Two nodes are in the same component exactly when their labels match.
2. For each edge `[a, b]`, read `keep = group[a]` and `gone = group[b]`. If they are equal, the edge is inside one component: skip it.
3. Otherwise merge: scan all `n` labels, change every `gone` to `keep`, and decrement `components`.
4. Return `components`.

## Complexity

- **Time:** O(n · e). Checking an edge is two array reads, but every merging edge scans all `n` labels. There can be up to `n − 1` merges, so a path of 10⁵ nodes costs about 10¹⁰ label checks.
- **Space:** O(n) for `group`.

## Compared with the best approach

Quick-find makes "same component?" as cheap as possible and pays for it on every merge: nothing records which nodes carry a label, so finding them means reading every label. Union-find flips the trade: a merge is one pointer change, and path compression with union by rank keeps the later finds almost free. Quick-find is still fine for a few hundred nodes, or when there are far more "same component?" questions than merges.
