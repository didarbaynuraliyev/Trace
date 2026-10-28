## Intuition

Each number gets one of two signs, so there are `2ⁿ` patterns. Yet the running sum after the first `i` numbers can only be one of the `2·total + 1` values from `−total` to `total`. Many patterns share a running sum, and from that point on they behave identically: whatever signs follow, they end at the same results. So you don't need to remember the patterns, only **how many** reach each running sum.

## Brute force: plain recursion

```java
int count(int[] nums, int i, int sum, int target) {
    if (i == nums.length) return sum == target ? 1 : 0;
    return count(nums, i + 1, sum + nums[i], target)
         + count(nums, i + 1, sum - nums[i], target);
}
```

This visits all `2ⁿ` patterns: **O(2ⁿ)** time. With 40 numbers that's about 10¹² calls.

## Memoization

The result of `count(i, sum)` depends only on `i` and the running `sum`, and there are `(n + 1)·(2·total + 1)` such pairs. Cache them in a map (or an array with an offset of `total`) and each pair is computed once: **O(n·total)**.

## Bottom-up table over running sums

`ways[i][s]` = number of sign patterns for the first `i` numbers whose sum is `s`. Store it at column `s + total` so negative sums fit in an array.

1. If `|target| > total`, return 0 right away.
2. `ways[0][0] = 1`: before any number, the sum is 0 in one way.
3. For every `i` and every sum `s` with a non-zero `ways[i - 1][s]`, add that count to `ways[i][s + num]` and to `ways[i][s − num]`.
4. Return `ways[n][target]`.

For `nums = [1, 1, 2, 2]` the rows (sums −6 … 6, zeros left out) go:

```
none   0:1
±1     −1:1  1:1
±1     −2:1  0:2  2:1
±2     −4:1  −2:2  0:2  2:2  4:1
±2     −6:1  −4:2  −2:3  0:4  2:3  4:2  6:1
```

and `ways[4][2] = 3`. Skipping sums whose count is 0 also keeps `s ± num` inside the table: a reachable sum of the first `i − 1` numbers is at most their total, so adding or subtracting `num` stays within `±total`.

## Space optimization and the subset-sum view

Each row depends only on the previous one, so two arrays of length `2·total + 1` are enough: **O(total)** space.

There is also a neat algebraic shortcut. Split the numbers into the ones with `+` (sum `P`) and the ones with `−` (sum `N`). Then `P − N = target` and `P + N = total`, so `P = (total + target) / 2`. The question becomes "how many subsets sum to `P`?", which is a 0/1 knapsack count:

```java
if ((total + target) % 2 != 0 || Math.abs(target) > total) return 0;
int goal = (total + target) / 2;
int[] dp = new int[goal + 1];
dp[0] = 1;
for (int num : nums)
    for (int s = goal; s >= num; s--)
        dp[s] += dp[s - num];
return dp[goal];
```

The inner loop goes **downwards** so each number is used at most once.

## Complexity

- **Time:** O(n·total). Each of the `n` rows scans `2·total + 1` sums.
- **Space:** O(n·total) for the table, O(total) with two rows, or O(total) with the subset-sum array.

## Pitfalls

- **Negative sums:** shift every sum by `total` before using it as an index.
- **Zeros count twice:** `+0` and `−0` are different assignments, so a 0 doubles every count. Pushing the count to `s + 0` and `s − 0` separately handles this automatically.
- **Unreachable target:** check `|target| > total` before indexing, or `target + total` falls outside the array.
- **Subset-sum parity:** if `total + target` is odd, no split exists and the answer is 0.
