## Intuition

Walk the street from left to right and look at one house at a time. For house `i` there are exactly two options:

- **Rob it.** Then house `i − 1` must be left alone, so add `nums[i]` to the best haul from houses `0..i − 2`.
- **Skip it.** Then the best haul is whatever was possible from houses `0..i − 1`.

So `best(i) = max(best(i − 1), best(i − 2) + nums[i])`, where `best` of a negative index is 0. For `[3, 10, 4, 2, 8]` this gives `3, 10, 10, 12, 18`.

Simple shortcuts don't work. Taking every other house misses `[5, 1, 1, 5]` (the answer 10 skips two houses in a row), and grabbing the richest house first misses `[3, 4, 3]` (the answer is 3 + 3).

## Brute force: plain recursion, O(2ⁿ)

```java
int best(int[] nums, int i) {
    if (i < 0) return 0;
    return Math.max(best(nums, i - 1), best(nums, i - 2) + nums[i]);
}
```

Call `best(nums, nums.length - 1)`. Both branches recurse, and they ask the same questions again and again: `best(i − 2)` is solved inside both of them. The number of calls grows like the Fibonacci numbers, hopeless for 100 houses.

## Memoization: O(n)

Only `n` different questions exist, `best(0)` to `best(n − 1)`. Store each answer in an array the first time it is computed (use `-1` for "not computed yet", since 0 is a valid haul) and return it on later calls. Each house is now decided once: O(n) time, O(n) memory.

## Bottom-up table

The recursion only ever looks at smaller indices, so fill the table from left to right:

```java
int[] best = new int[n];
for (int i = 0; i < n; i++) {
    int skip = i >= 1 ? best[i - 1] : 0;
    int rob = (i >= 2 ? best[i - 2] : 0) + nums[i];
    best[i] = Math.max(skip, rob);
}
return best[n - 1];
```

## Two variables: O(1) space

Each entry reads only the two entries before it. Keep them as `oneBack` (`best[i − 1]`) and `twoBack` (`best[i − 2]`), both 0 at the start, which also removes the index checks. For every house compute `current = max(oneBack, twoBack + nums[i])`, then slide: `twoBack = oneBack`, `oneBack = current`. At the end `oneBack` is the answer.

## Complexity

- **Time:** O(n). One comparison per house.
- **Space:** O(1). Two integers.

## Pitfalls

- **`best[i]` means "houses `0..i`", not "house `i` is robbed".** If you define it as "the best haul that robs house `i`", the answer is no longer the last entry and you have to take a maximum at the end.
- **Skipping two houses in a row is allowed.** The recurrence handles it automatically, because `best[i − 1]` may itself come from skipping.
- **Slide in the right order.** Set `twoBack = oneBack` before `oneBack = current`, or you lose the old `oneBack`.
