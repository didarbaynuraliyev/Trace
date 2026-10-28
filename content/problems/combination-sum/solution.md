## Intuition

Build a combination one number at a time and keep track of how much is still missing. When the remainder hits `0` the path is an answer; when every candidate is bigger than the remainder, the path is a dead end.

The only trap is duplicates. `[2, 2, 5]` and `[5, 2, 2]` are the same combination, so the search must produce each one in a single canonical order. The simplest canonical order is non-decreasing: once you have picked candidate `i`, you may pick `i` again or anything after it, but never an earlier one.

## Brute force

Generate every sequence of picks whose sum is at most `target`, sort each sequence that hits the target, and drop repeats with a set. It works, but it explores the same combination once per ordering (`[2, 2, 5]` alone is found three times) and needs extra memory and sorting to clean up.

## Backtracking in sorted order

1. Sort `candidates` ascending.
2. `backtrack(remaining, start, path)`:
   - If `remaining == 0`, store a copy of `path`.
   - Loop `i` from `start`. If `candidates[i] > remaining`, **break**: the array is sorted, so the rest are too big as well.
   - Otherwise append `candidates[i]`, recurse with `remaining - candidates[i]` and **start `i`** (not `i + 1`, because reuse is allowed), then remove it.

With `[2, 4, 5]` and target `9`, the search tries `2, 2, 2, 2` (remainder `1`, every candidate overshoots), backs up, finds `2, 2, 5`, and later `4, 5`. It never tries `5, 4`, because the call after `5` starts at index 2.

## Complexity

- **Time:** O(n^(t/m)) in the worst case, where `t` is the target and `m` the smallest candidate: the recursion is at most `t/m` levels deep and each level loops over at most `n` candidates. Sorting adds O(n log n).
- **Space:** O(t/m) for the recursion and the path, not counting the output.

## Pitfalls

- **Passing `i + 1`** forbids reuse and misses answers like `[2, 2, 5]`.
- **Starting every loop at `0`** produces the same combination in several orders.
- **`continue` instead of `break`** is still correct but wastes time; the early stop only works because the array is sorted.
- **Store a copy** of the path, not the shared list.
