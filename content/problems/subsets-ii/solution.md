## Intuition

Plain subset generation treats the two 3s in `[3, 1, 3]` as different items, so `[3]` and `[1, 3]` come out twice. What really matters is how many copies of each value a subset has.

Sort first so equal values are adjacent: `[1, 3, 3]`. Now build subsets by repeatedly choosing the **next element** of the path from the positions after the last one taken. In one call, once the first 3 has been tried as the next element, every subset that continues with a 3 has been recorded. Choosing the second 3 for that same slot would rebuild exactly the same subsets, so it is skipped. A deeper call is choosing a different slot, so it may still take the second 3; that is how `[3, 3]` and `[1, 3, 3]` are found.

## Brute force

Generate all `2ⁿ` subsets, sort each one, and keep a set of those already seen. The result is correct but every duplicate is still built, sorted and hashed, which takes O(n · 2ⁿ) time plus O(n · 2ⁿ) memory for the set no matter how many values repeat.

## Backtracking with a same-depth skip

1. Sort `nums`.
2. `backtrack(start, path)`:
   - Record a copy of `path`. Every node of this search is a different subset, not only the leaves.
   - For `i` from `start` to `n − 1`:
     - If `i > start` and `nums[i] == nums[i - 1]`, **continue**.
     - Append `nums[i]`, recurse with `i + 1`, remove it.

For `[1, 3, 3]` the calls record `[]`, `[1]`, `[1, 3]`, `[1, 3, 3]`, `[3]`, `[3, 3]`. The skip fires twice: under `[1]` and under `[]`, both times at the second 3.

## Complexity

- **Time:** O(n · 2ⁿ). There are at most `2ⁿ` subsets and each is copied in O(n). Sorting adds O(n log n).
- **Space:** O(n) for the recursion and the path, not counting the output.

## Pitfalls

- **The condition is `i > start`, not `i > 0`.** With `i > 0` the second 3 can never follow the first one, and `[3, 3]` is lost.
- **Sort before searching.** Without sorting, `[3, 1, 3]` keeps the 3s apart and the neighbour check never sees them.
- **Record at every call,** not only when `start == n`. In this formulation each call is a distinct subset.
