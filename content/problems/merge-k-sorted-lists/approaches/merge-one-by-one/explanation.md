## How it works

1. Initialize an accumulator `merged = null`.
2. For each `list` in `lists`, set `merged = mergeTwo(merged, list)` using the standard O(1)-space two-list merge.
3. Return `merged`.

## Complexity

- **Time:** O(N · k). Nodes from early lists stay inside `merged` and get re-traversed on every later round. With `k = 2·10⁴` lists of `10` nodes (`N = 2·10⁵`), `merged` has average length `N / 2 = 10⁵`, so `k` merges walk roughly `k · N / 2 ≈ 2·10⁹` nodes.
- **Space:** O(1) extra. Only `dummy`, `tail`, and loop pointers.

## Compared with the best approach

Both algorithms rely solely on `mergeTwo` with O(1) extra space—the entire difference is the **shape of the merge tree**. Folding left-to-right builds a lopsided chain of depth `k`, whereas pairing adjacent lists round by round balances the tree to depth `⌈log₂ k⌉` (at most 15 rounds at `k = 2·10⁴`), cutting runtime from O(N · k) to O(N log k).
