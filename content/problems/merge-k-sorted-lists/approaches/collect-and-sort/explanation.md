## How it works

1. Walk every list in `lists` and append all `N` `ListNode` references into a single `ArrayList<ListNode>` (`nodes`).
2. If `nodes` is empty, return `null`.
3. Sort `nodes` by `val` using `Integer.compare(a.val, b.val)`.
4. Relink `nodes.get(i).next = nodes.get(i + 1)` across the array, set the final node's `next = null`, and return `nodes.get(0)`.

## Complexity

- **Time:** O(N log N). Sorting all `N` nodes ignores the sorted runs (though Java's TimSort partially exploits natural runs in practice, worst-case work is still O(N log N) vs O(N log k)).
- **Space:** O(N). All `N` node references—up to `2·10⁵` entries—are buffered in `nodes`.

## Compared with the best approach

Collecting node references and sorting reuses the input nodes (satisfying the problem rule) in under twenty lines of code. Still, when `k` is much smaller than `N` (say `k = 8` sorted lists totaling `2·10⁵` nodes), `log₂ k = 3` whereas `log₂ N ≈ 18`, and buffering all `N` nodes wastes O(N) memory that bottom-up pairwise merging avoids completely.
