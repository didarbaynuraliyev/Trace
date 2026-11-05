## Intuition

The `k`-th largest value is the smallest member of "the `k` largest values". Scan the array while maintaining exactly that group. A newcomer joins it, and if the group grows to `k + 1`, its smallest member leaves: `k` values are at least as large, so it cannot be the `k`-th largest. The group needs one fast operation, "find and remove the smallest", which is what a min-heap provides.

## Min-heap of size k

1. Push each value into a min-heap.
2. If the heap now holds `k + 1` values, pop the root.
3. After the scan, return the root.

For `[7, 2, 9, 4, 6]` and `k = 2`: the heap becomes `{7}`, then `{2, 7}`. When `9` arrives the heap is `{2, 7, 9}` and the root `2` is dropped. `4` and `6` each enter and are dropped right away, being the smallest. The heap ends as `{7, 9}` and the answer is its root, `7`.

## Complexity

- **Time:** O(n log k) worst case: each value costs at most one push and one pop on a heap of size `k + 1`.
- **Space:** O(k) for the heap.

## Pitfalls

- **Use a min-heap, not a max-heap.** A max-heap of all `n` values works too, but it costs O(n) space and `k` pops. The size-`k` min-heap keeps the weakest candidate on top.
- **Duplicates count.** `[5, 5, 1]` has `5` as its 2nd largest, so never deduplicate.
- **When Quickselect is preferable:** 3-way Quickselect runs in O(n) expected time and O(1) extra space when mutating `nums` is allowed, at the cost of an O(n²) worst case.
