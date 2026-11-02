## Intuition

Walk the street from left to right and look at one house at a time. For house `i` there are exactly two options:

- **Rob it.** Then house `i − 1` must be left alone, so add `nums[i]` to the best haul from houses `0..i − 2`.
- **Skip it.** Then the best haul is whatever was possible from houses `0..i − 1`.

So `best(i) = max(best(i − 1), best(i − 2) + nums[i])`, where `best` of a negative index is 0. For `[3, 10, 4, 2, 8]` this gives `3, 10, 10, 12, 18`.

Simple shortcuts don't work. Taking every other house misses `[5, 1, 1, 5]` (the answer 10 skips two houses in a row), and grabbing the richest house first misses `[3, 4, 3]` (the answer is 3 + 3).

## Bottom-up with two variables

The recurrence only ever looks at smaller indices, so the answers can be filled in from left to right, like a table `best[0..n − 1]`. But each entry reads only the two entries before it, so two variables are enough: `oneBack` (`best[i − 1]`) and `twoBack` (`best[i − 2]`). Both start at 0, which also removes the index checks.

1. For each house, `current = max(oneBack, twoBack + nums[i])`.
2. Slide: `twoBack = oneBack`, then `oneBack = current`.
3. After the last house, `oneBack` is the answer.

For `[3, 10, 4, 2, 8]`, `oneBack` takes the values `3, 10, 10, 12, 18`.

## Complexity

- **Time:** O(n). One comparison per house.
- **Space:** O(1). Two integers.

## Pitfalls

- **`best[i]` means "houses `0..i`", not "house `i` is robbed".** If you define it as "the best haul that robs house `i`", the answer is no longer the last entry and you have to take a maximum at the end.
- **Skipping two houses in a row is allowed.** The recurrence handles it automatically, because `best[i − 1]` may itself come from skipping.
- **Slide in the right order.** Set `twoBack = oneBack` before `oneBack = current`, or you lose the old `oneBack`.
