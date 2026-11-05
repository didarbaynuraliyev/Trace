## Intuition

On a straight street the rule is `best(i) = max(best(i − 1), best(i − 2) + nums[i])`: skip house `i`, or rob it on top of the best haul two houses back. The circle only adds one new pair of neighbours, house `0` and house `n − 1`, so no valid plan robs both. That means every valid plan

- leaves out house `n − 1`, so it is a plan for the straight street `0..n − 2`, **or**
- leaves out house `0`, so it is a plan for the straight street `1..n − 1`.

Solve both straight streets and return the larger answer. For `[6, 2, 3, 7, 1]` the first street gives 13 (houses 0 and 3) and the second gives 9, so the answer is 13.

## Two straight streets, two variables each

Each straight street is the ordinary House Robber problem: fill in the best haul house by house, left to right, where each entry reads only the two entries before it. So no table is needed, and a helper `robLine(nums, from, to)` with `twoBack` and `oneBack` is enough. Call it for `(0, n − 2)` and `(1, n − 1)` and return the maximum. The animation draws each street as one row of a grid so you can follow the values, but the code only ever keeps the last two. A single house is a special case: both ranges would be empty, so return `nums[0]` directly.

## Complexity

- **Time:** O(n). Two passes over at most `n − 1` houses.
- **Space:** O(1). A few integers.

## Pitfalls

- **One house.** With `n = 1` the ranges `0..−1` and `1..0` are both empty and the helper returns 0. Handle it first.
- **Don't drop both ends at once.** Solving only `1..n − 2` misses plans that rob one of the end houses, such as `[400, 0, 0, 400]` → 400.
- **Two houses.** `[a, b]` are neighbours both ways round the circle, and the two ranges are just `[a]` and `[b]`, so the answer is `max(a, b)`. The general code handles it.
