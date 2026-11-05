## How it works

1. Sort `candidates`, so a loop can **break** at the first value bigger than `remaining`.
2. `backtrack(remaining, start, path)` loops `i` from `start` and recurses with `i + 1`, so each position is used at most once. This is the best approach **without** its skip line: nothing stops a call from trying a second copy of a value it has already tried in the same slot.
3. When `remaining == 0`, add a copy of `path` to the `HashSet` `seen`. Paths come out in sorted order, so two picks of the same values give equal lists, and `seen.add` simply ignores the repeat.
4. Return the contents of `seen`.

## Complexity

- **Time:** O(n · 2ⁿ). It visits every choice of **positions** whose sum stays within the target, and copies and hashes each hit. With one hundred 1s and target 30 that is C(100, 30) ≈ 2.9·10²⁵ hits, all equal to the single answer `[1, 1, …, 1]`.
- **Space:** O(n) for the recursion and the path, besides the set of answers.

## Compared with the best approach

On distinct values the two searches are identical. With repeated values, this one explores the same subtree once for every copy of a value that could fill a slot, so `[1, 3]` from `[1, 1, 2, 3, 3]` is built four times and three of them are thrown away. The best approach skips a value the current call has already tried, so each distinct combination is built exactly once: 31 calls for the hundred 1s, where this search would need about 5·10²⁵ and times out. Deduplicating at the end is still a handy safety net when you can't sort the input or can't prove your search avoids repeats, as long as the input has few duplicates.
