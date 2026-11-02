## How it works

1. Compute the tree's height `h` with a post-order helper.
2. For each target depth `d` from `0` to `h - 1`, launch a fresh preorder search `collectAtDepth(root, d, level)` that decrements `remaining` at each step and records `node.val` when `remaining == 0`.
3. Append each `level` to `levels` and return `levels`.

## Complexity

- **Time:** O(n · h). Every pass re-walks all shallower levels on the way down—up to `n · (n + 1) / 2 ≈ 5·10⁷` visits on a skewed tree of `n = 10⁴` nodes.
- **Space:** O(h) extra stack space besides the O(n) output.

## Compared with the best approach

Iterative deepening visits levels in left-to-right order without a queue or a random-access list of lists, which makes it a useful trick in memory-constrained search problems. Here, the output itself already holds all `n` values in `levels`, so re-walking upper levels `h` times is pure waste compared with draining a BFS queue in O(n) time.
