## Intuition

This is Combination Sum with two changes: each position may be used only once, and the input can contain equal values. The first change is easy: after taking index `i`, the next call starts at `i + 1`. The second is the real problem. With `[1, 1, 2, 3, 3]` and target `4`, the combination `[1, 3]` can be formed from either 1 and either 3, four ways in total, but must be listed once.

Sorting puts equal values next to each other. Now think about one call choosing the **next** element of the path. If it already tried the value `3` in that slot, trying another `3` in the same slot leads to exactly the same set of completions. So within one loop, only the first copy of each value gets explored. A deeper call is a different slot, so it may still take the next copy, which is how `[1, 1, 2]` is found.

## Brute force

Enumerate every subset, keep those that sum to `target`, sort each one and deduplicate with a set. That costs O(n · 2ⁿ) no matter what, and with 100 copies of `1` and target `30` it would explore an astronomical number of index choices that all produce the same `[1, 1, …, 1]`.

## Backtracking with a same-depth skip

1. Sort `candidates`.
2. `backtrack(remaining, start, path)`:
   - If `remaining == 0`, store a copy of `path`.
   - For `i` from `start`:
     - If `i > start` and `candidates[i] == candidates[i - 1]`, **continue**: this slot already tried that value.
     - If `candidates[i] > remaining`, **break**: everything after it is at least as big.
     - Append `candidates[i]`, recurse with `remaining - candidates[i]` and `i + 1`, then remove it.

The condition is `i > start`, not `i > 0`. At `i == start` the previous equal value belongs to the path itself, so using this copy is a genuinely new combination with one more of that value.

## Complexity

- **Time:** O(n · 2ⁿ) in the worst case, since each of up to `2ⁿ` paths can be copied in O(n). The skip makes repeated values cost no more than distinct ones, and the target bound cuts most branches.
- **Space:** O(n) for the recursion and the path, not counting the output.

## Pitfalls

- **Skipping with `i > 0`** also blocks `[1, 1, 2]`, because the second 1 is then rejected even as the next element after the first.
- **Forgetting to sort** leaves equal values apart, and the neighbour check misses them.
- **Passing `i` instead of `i + 1`** reuses the same position, which is Combination Sum I.
- **Deduplicating at the end** with a set gives the right answer but can time out on inputs with many equal values.
