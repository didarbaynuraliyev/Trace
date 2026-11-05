## How it works

1. Leave `candidates` unsorted. `backtrack(remaining, start, path)` loops `i` from `start`, like the best approach, so each combination is built once in index order and no deduplication is needed.
2. For each `i` it appends `candidates[i]` and recurses with `remaining - candidates[i]` and the same `i`, **without checking first** whether the candidate fits.
3. A call that receives `remaining < 0` returns at once: the last pick overshot. A call with `remaining == 0` stores a copy of `path`.

## Complexity

- **Time:** O(n^(t/m + 1)), where `t` is the target and `m` the smallest candidate. The useful part of the search is the same as the best approach's, but every live call also makes a call for each candidate that doesn't fit, so the tree grows one more level of dead ends. With candidates 11…40 and target 40 it makes 3,055 calls, 2,893 of them dead.
- **Space:** O(t/m) for the recursion and the path, not counting the output.

## Compared with the best approach

It finds the same combinations and never repeats one, but it pays a whole call for every overshoot. Sorting lets the best approach check `candidates[i] > remaining` before recursing and **break**, because every later candidate is bigger still: 162 calls on that same input instead of 3,055. Without the sort, even a `continue` before the call would still test every remaining candidate. It is the shape many people write first, and with targets of at most 40 it is accepted, but the early break is a one-line win once the array is sorted.
