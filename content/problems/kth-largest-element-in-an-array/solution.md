## Intuition

The `k`-th largest value is the smallest member of "the `k` largest values". Scan the array while maintaining exactly that group. A newcomer joins it, and if the group grows to `k + 1`, its smallest member leaves: `k` values are at least as large, so it cannot be the `k`-th largest. The group needs one fast operation, "find and remove the smallest", which is what a min-heap provides.

## Brute force: O(n log n) or O(n·k)

Sorting and reading index `n - k` is correct and runs in O(n log n). Repeatedly scanning for the maximum and removing it `k` times costs O(n·k), which for `n = 10⁵` and `k = 5·10⁴` is about 5·10⁹ steps and fails the time limit.

## Min-heap of size k

1. Push each value into a min-heap.
2. If the heap now holds `k + 1` values, pop the root.
3. After the scan, return the root.

For `[7, 2, 9, 4, 6]` and `k = 2`: the heap becomes `{7}`, then `{2, 7}`. When `9` arrives the heap is `{2, 7, 9}` and the root `2` is dropped. `4` and `6` each enter and are dropped right away, being the smallest. The heap ends as `{7, 9}` and the answer is its root, `7`.

## Quickselect

Quicksort's partition step puts a pivot into its final sorted position, with larger values on one side and smaller values on the other. If the pivot lands exactly at position `k - 1` in descending order, it is the answer. Otherwise recurse into **only** the side that contains position `k - 1`. With a random pivot each step discards a constant fraction of the array on average, so the expected time is O(n) and the extra space is O(1). The worst case is O(n²), and inputs with many equal values need a three-way partition to stay fast.

## Complexity

- **Time:** O(n log k) for the heap: each value costs at most one push and one pop on a heap of size `k + 1`. Quickselect is O(n) on average.
- **Space:** O(k) for the heap. Quickselect works in place.

## Pitfalls

- **Use a min-heap, not a max-heap.** A max-heap of all `n` values works too, but it costs O(n) space and `k` pops. The size-`k` min-heap keeps the weakest candidate on top.
- **Duplicates count.** `[5, 5, 1]` has `5` as its 2nd largest, so never deduplicate.
- **Off by one in quickselect.** The `k`-th largest is index `n - k` in ascending order, or `k - 1` in descending order. Mixing them up returns a neighbour of the answer.
