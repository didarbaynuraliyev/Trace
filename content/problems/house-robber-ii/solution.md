## Intuition

On a straight street the rule is `best(i) = max(best(i − 1), best(i − 2) + nums[i])`: skip house `i`, or rob it on top of the best haul two houses back. The circle only adds one new pair of neighbours, house `0` and house `n − 1`, so no valid plan robs both. That means every valid plan

- leaves out house `n − 1`, so it is a plan for the straight street `0..n − 2`, **or**
- leaves out house `0`, so it is a plan for the straight street `1..n − 1`.

Solve both straight streets and return the larger answer. For `[6, 2, 3, 7, 1]` the first street gives 13 (houses 0 and 3) and the second gives 9, so the answer is 13.

## Brute force: plain recursion, O(2ⁿ)

Make the rob-or-skip choice recursively and remember whether house 0 was robbed, so that the last house can be refused in that case:

```java
int best(int[] nums, int i, boolean tookFirst) {
    if (i >= nums.length) return 0;
    if (i == nums.length - 1 && tookFirst) return 0;
    int skip = best(nums, i + 1, tookFirst);
    int rob = nums[i] + best(nums, i + 2, tookFirst || i == 0);
    return Math.max(skip, rob);
}
```

Calling `best(nums, 0, false)` is correct, but the two branches overlap heavily and the number of calls grows exponentially.

## Memoization: O(n)

The state is `(i, tookFirst)`, only `2n` combinations. Cache each result in a `2 × n` table and every state is solved once: O(n) time and memory. Notice that `tookFirst` never changes after house 0, which already hints that there are really two separate problems.

## Bottom-up table

Split the two cases explicitly: one table for houses `0..n − 2`, one for houses `1..n − 1`, each filled left to right with the straight-street rule. The animation draws them as the two rows of one grid.

## Two straight streets, two variables each: O(1) space

Each straight street only ever reads the last two entries of its row, so a helper `robLine(nums, from, to)` with `twoBack` and `oneBack` is enough. Call it for `(0, n − 2)` and `(1, n − 1)` and return the maximum. A single house is a special case: both ranges would be empty, so return `nums[0]` directly.

## Complexity

- **Time:** O(n). Two passes over at most `n − 1` houses.
- **Space:** O(1). A few integers.

## Pitfalls

- **One house.** With `n = 1` the ranges `0..−1` and `1..0` are both empty and the helper returns 0. Handle it first.
- **Don't drop both ends at once.** Solving only `1..n − 2` misses plans that rob one of the end houses, such as `[400, 0, 0, 400]` → 400.
- **Two houses.** `[a, b]` are neighbours both ways round the circle, and the two ranges are just `[a]` and `[b]`, so the answer is `max(a, b)`. The general code handles it.
