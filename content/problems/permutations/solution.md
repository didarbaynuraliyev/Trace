## Intuition

An ordering is built position by position. The first position can hold any of the `n` numbers, the second any of the remaining `n − 1`, and so on, which is where `n!` comes from. A depth-first search that fills one position per level, and remembers which numbers are already placed, walks exactly these choices.

Unlike subsets, order matters here, so every call loops over **all** indices, not just the ones after the last pick. The `used` flags are what stop a number from appearing twice.

## Brute force

Generate all `nⁿ` sequences of length `n` and keep those without repeats. For `n = 6` that is 46,656 sequences for 720 answers, and the gap grows quickly. Checking "is this number already in the path?" by scanning the path also adds a factor of `n` to every step; a boolean array answers it in O(1).

## Backtracking with a used array

1. `backtrack()` fills position `path.size()`.
2. If the path holds all `n` numbers, store a copy.
3. Otherwise, for each `i` with `used[i] == false`:
   - mark `used[i] = true` and append `nums[i]`,
   - recurse to fill the next position,
   - remove `nums[i]` and set `used[i] = false`.

With `[7, 2, 5]` the search records `[7, 2, 5]`, frees 5 (nothing else fits position 2), frees 2, puts 5 in position 1 and then 2 in position 2, giving `[7, 5, 2]`.

## Complexity

- **Time:** O(n · n!). There are `n!` leaves, each copied in O(n), and the inner calls add only a constant factor.
- **Space:** O(n) for the recursion, the path and the `used` array, not counting the output.

## Pitfalls

- **Forgetting to reset `used[i]`** after the recursive call makes every later branch think the number is still taken, and most orderings go missing.
- **Store a copy** of the path, not the shared list.
- **Starting the loop at a `start` index** like in Subsets produces only one ordering per subset; permutations need every unused index at every level.
