## How it works

1. Sort `nums` in place. The two copies of every value become neighbours.
2. Walk the pairs with `i = 0, 2, 4, …`. Before the lone value, every pair starts at an even index, so `nums[i] == nums[i + 1]`.
3. The first `i` where `nums[i] != nums[i + 1]` is the lone value: it took the even slot its partner would have filled. If every pair matches, the lone value is the last element.

## Complexity

- **Time:** O(n log n) for the sort, plus O(n) for the walk.
- **Space:** O(1) extra, because the array is sorted in place (Java's sort for `int[]` still uses a small O(log n) stack).

## Compared with the best approach

It's accepted and easy to reason about, but the sort does about 18 comparisons per element at `n = 3·10⁵` to line up pairs that XOR cancels without lining them up. It also reorders the caller's array. It's a fine choice when the input is already sorted: then the walk alone is O(n) with O(1) space, and you could even binary search for the first pair that starts at an odd index.
