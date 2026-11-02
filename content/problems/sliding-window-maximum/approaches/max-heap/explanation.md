## How it works

Push every `(nums[right], right)` pair into a max-heap ordered by value. Expired elements buried deeper in the heap don't affect the maximum, so leave them alone and only `poll()` the root while `heap.peek()[1] <= right - k`. Once `right >= k - 1`, `heap.peek()[0]` is the current window's maximum.

## Complexity

- **Time:** O(n log n). Each element is pushed once and polled at most once; on an increasing array, expired smaller elements never reach the root, so the heap grows to size `n` and each `offer` costs `O(log n)` (`~5.5·10⁶` heap comparisons at `n = 3·10⁵`).
- **Space:** O(n). Up to `n` `int[2]` pairs accumulate in the heap when values strictly increase.

## Compared with the best approach

Lazy deletion on a heap is a general-purpose pattern that also works when arbitrary elements are inserted and expired out of order. For a sliding window, though, older smaller elements can never outlive or outrank a newer larger arrival—retiring them immediately at the back of an `ArrayDeque` drops the `log n` factor and caps memory at `O(k)` instead of `O(n)`.
