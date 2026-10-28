## Intuition

Let `reach(i)` be the least you must pay to be **standing** on step `i` (the top is `i = n`). You arrive on step `i` by leaving step `i − 1` or step `i − 2`, and leaving a step costs its fee. So

`reach(i) = min(reach(i − 1) + cost[i − 1], reach(i − 2) + cost[i − 2])`, with `reach(0) = reach(1) = 0` because both are free starting points.

For `cost = [2, 7, 4, 9, 1]`: `reach = [0, 0, 2, 6, 6, 7]`, so the top costs 7.

## Brute force: plain recursion, O(2ⁿ)

```java
int reach(int[] cost, int i) {
    if (i <= 1) return 0;
    return Math.min(reach(cost, i - 1) + cost[i - 1], reach(cost, i - 2) + cost[i - 2]);
}
```

Call `reach(cost, cost.length)`. Every call splits in two, and the same steps are priced over and over, so the call tree grows like the Fibonacci numbers. With 1000 steps it never finishes.

## Memoization: O(n)

There are only `n + 1` distinct questions. Cache each `reach(i)` the first time it is computed (for example in an `int[]` filled with `-1`) and return the cached value on every later call. Each step is priced once: O(n) time, O(n) memory for the cache and the recursion stack.

## Bottom-up table

Every `reach(i)` depends only on smaller steps, so fill an array from the bottom up:

```java
int[] reach = new int[n + 1];
for (int i = 2; i <= n; i++) {
    reach[i] = Math.min(reach[i - 1] + cost[i - 1], reach[i - 2] + cost[i - 2]);
}
return reach[n];
```

`reach[0]` and `reach[1]` are already 0 in a fresh Java array.

## Two variables: O(1) space

The loop only ever reads the two previous entries. Keep them in `oneBelow` (`reach[i − 1]`) and `twoBelow` (`reach[i − 2]`). After computing `current`, shift: `twoBelow = oneBelow`, `oneBelow = current`. When the loop finishes, `oneBelow` is the cost of the top.

## Complexity

- **Time:** O(n). One comparison per step.
- **Space:** O(1). Two integers.

## Pitfalls

- **The top is past the last step.** The answer is `reach[n]`, not `reach[n − 1]`: you still have to leave the last step (or the one before it) and pay its fee.
- **Don't pay for the starting step on arrival.** In this formulation a fee is paid when you *leave* a step, so `reach(0)` and `reach(1)` are 0, not `cost[0]` and `cost[1]`.
- **Charge the step you leave, not the one you land on.** Arriving on step `i` with a 1-step costs `cost[i − 1]`. Writing `cost[i]` instead charges for the destination, and breaks at the top, which has no fee at all.
