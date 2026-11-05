## Intuition

Each number gets one of two signs, so there are `2ⁿ` patterns. Don't look at the patterns, look at the two groups they make. Call `P` the sum of the numbers that get a `+` and `N` the sum of the ones that get a `−`. Every number is in exactly one group, so:

- `P + N = total`
- `P − N = target`

Adding the two equations gives `2·P = total + target`, so `P = (total + target) / 2` is fixed by the input. A sign pattern is just a choice of which numbers go in the `+` group, and it evaluates to `target` exactly when that group adds up to `P`. So the question becomes: **how many subsets of `nums` add up to `P`?**

If `|target| > total`, or `total + target` is odd, no group can have that sum, and the answer is 0.

## Subset-sum count in one row

```java
int goal = (total + target) / 2;
int[] ways = new int[goal + 1];
ways[0] = 1;
for (int num : nums) {
    for (int sum = goal; sum >= num; sum--) {
        ways[sum] += ways[sum - num];
    }
}
return ways[goal];
```

1. `ways[s]` is the number of subsets of the numbers seen so far with sum `s`. Before any number, only the empty subset exists: `ways[0] = 1`.
2. A new `num` either stays out of a subset (`ways[s]`, unchanged) or joins a subset of the earlier numbers with sum `s − num` (`ways[s − num]`). So `ways[s] += ways[s − num]`.
3. Sweep `s` **downward**: then `ways[s − num]` hasn't been updated for this `num` yet, and each number joins a subset at most once.
4. Return `ways[goal]`.

For `nums = [1, 1, 2, 2]` and `target = 2`: `total = 6` and `goal = 4`. The row goes:

```
start   1 0 0 0 0
+1      1 1 0 0 0
+1      1 2 1 0 0
+2      1 2 2 2 1
+2      1 2 3 4 3
```

`ways[4] = 3`: the subsets `{1, 1, 2}` (with either 2) and `{2, 2}`. The last one is the pattern `−1 −1 +2 +2`.

## Complexity

- **Time:** O(n·total). At most `n·goal` additions, and `goal ≤ total`.
- **Space:** O(total). One row of `goal + 1` counts.

## Pitfalls

- **Range and parity first:** check `|target| > total` and an odd `total + target` before computing `goal`, or the index is negative or the division rounds.
- **Sweep downward:** an upward sweep reads counts that already include the current number, so a number could join twice. That is the unbounded version, as in Coin Change II.
- **Zeros count twice:** `+0` and `−0` are different assignments. With `num = 0` the loop runs down to `sum = 0` and doubles every count, which is exactly right.
- **Overflow:** counts for smaller sums can exceed the final answer. Java `int` addition wraps around consistently, so as long as the final answer fits, it comes out right.
