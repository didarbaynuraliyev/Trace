## Intuition

Don't try to list sequences. Look at the **last move** instead. A sequence that ends on step `i` finishes with either a 1-step from step `i − 1` or a 2-step from step `i − 2`. These two groups never overlap, and each one is exactly as large as the number of ways to reach its starting step. So

`ways(i) = ways(i − 1) + ways(i − 2)`, with `ways(0) = 1` (stay on the ground) and `ways(1) = 1`.

For `n = 4`: `ways(2) = 1 + 1 = 2`, `ways(3) = 2 + 1 = 3`, `ways(4) = 3 + 2 = 5`.

## Brute force: plain recursion, O(2ⁿ)

Turn the recurrence straight into code:

```java
int ways(int i) {
    if (i <= 1) return 1;
    return ways(i - 1) + ways(i - 2);
}
```

It is correct, but every call branches into two, and the same subproblems are solved again and again: `ways(n − 2)` is computed twice, `ways(n − 3)` three times, `ways(n − 4)` five times. The call tree has about 1.6ⁿ nodes, which for `n = 45` is billions of calls.

## Memoization: O(n)

There are only `n + 1` different questions (`ways(0)` … `ways(n)`). Store each answer the first time it is computed and return the stored value afterwards:

```java
int ways(int i, int[] memo) {
    if (i <= 1) return 1;
    if (memo[i] == 0) memo[i] = ways(i - 1, memo) + ways(i - 2, memo);
    return memo[i];
}
```

Every value is now computed once, so the time drops to O(n). It still uses O(n) memory for the memo and for the call stack.

## Bottom-up table

The recursion always asks for smaller steps first, so fill the table in that order and drop the recursion:

```java
int[] ways = new int[n + 1];
ways[0] = 1;
ways[1] = 1;
for (int i = 2; i <= n; i++) ways[i] = ways[i - 1] + ways[i - 2];
return ways[n];
```

## Two variables: O(1) space

When `ways[i]` is computed, only `ways[i − 1]` and `ways[i − 2]` are read. Anything older is never touched again. So keep two variables, `oneBelow` and `twoBelow`, and slide them up one step per iteration: the new count becomes `oneBelow`, and the old `oneBelow` becomes `twoBelow`. After the loop, `oneBelow` is `ways(n)`.

## Complexity

- **Time:** O(n). One addition per step.
- **Space:** O(1). Two integers, whatever `n` is.

## Pitfalls

- **`ways(0) = 1`, not 0.** "Make no moves" is one valid way to be on the ground. With 0 there, every later count comes out wrong.
- **Handle `n = 1`.** The loop runs from 2, so `n = 1` must return the initial `oneBelow = 1` without entering it.
- **Update in the right order.** Shift `twoBelow = oneBelow` before overwriting `oneBelow`, or both variables end up holding the same value.
- **Overflow is not an issue here:** `ways(45) = 1 836 311 903` still fits in an `int`, but `ways(46)` would not.
