## How it works

1. Sort `nums` in place.
2. Walk the indices. Before the gap, every number sits at its own index: `nums[i] == i`.
3. The first index where `nums[i] != i` is the missing number. If there is none, every number `0 … n−1` is present and the answer is `n`.

## Complexity

- **Time:** O(n log n) for the sort, plus O(n) for the scan.
- **Space:** O(1) extra, because the array is sorted in place (Java's sort for `int[]` still uses a small O(log n) stack).

## Compared with the best approach

It's accepted and easy to reason about, but the sort does about 18 comparisons per element at `n = 3·10⁵` just to find one gap. It also reorders the caller's array. XOR reaches the same answer in a single pass, without touching the input.
