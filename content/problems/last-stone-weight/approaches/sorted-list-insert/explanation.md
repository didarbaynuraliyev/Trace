## How it works

1. Copy `stones` into `pile` and sort it once in ascending order.
2. Each round removes the last two elements (`heaviest` and `second`) in O(1) time.
3. If `diff = heaviest - second > 0`, binary-search `pile` for the first index `lo` with `pile.get(lo) >= diff` and call `pile.add(lo, diff)` to keep `pile` sorted.
4. Return the remaining stone or `0`.

## Complexity

- **Time:** O(n²). Sorting once is O(n log n) and binary search takes O(log n) per round, but `pile.add(lo, diff)` shifts up to O(n) elements on each of the `n − 1` rounds.
- **Space:** O(n) for `pile`.

## Compared with the best approach

Sorting once and maintaining order avoids the redundant log factor of re-sorting the whole list every round, and on `n ≤ 30` array shifts are tiny. For larger `n`, contiguous list insertion still costs O(n) per round whenever a small leftover lands near the front, whereas a binary max-heap restores partial order along a single root-to-leaf path in O(log n).
