## Intuition

The hard part is not counting, it is counting each combination **once**. If you build sequences coin by coin, `3 + 1 + 1`, `1 + 3 + 1` and `1 + 1 + 3` are three sequences but one combination.

The fix is to decide the coin values one at a time, in a fixed order: first how many of `coins[0]`, then how many of `coins[1]`, and so on. Every combination then has exactly one way to be built.

That gives a clean split for "combinations of amount `a` using the first `i` coin values":

- combinations that use **no** coin of value `coins[i - 1]`: the same as using only the first `i - 1` values;
- combinations that use **at least one**: remove one copy, and what's left is a combination of `a - coins[i - 1]` that may still use this coin.

## Brute force: plain recursion

```java
int count(int[] coins, int i, int a) {
    if (a == 0) return 1;
    if (a < 0 || i == coins.length) return 0;
    return count(coins, i, a - coins[i]) + count(coins, i + 1, a);
}
```

Each call either takes another copy of `coins[i]` or moves on to the next value, so no combination is produced twice. But the call tree explodes: with many small coins and an amount in the thousands it never finishes. Even when the answer is 0, for example only even coins and an odd amount, the recursion still explores every partial combination.

## Memoization

`count(i, a)` depends only on `i` and `a`, and there are `(n + 1)·(amount + 1)` such pairs. Store each result the first time and the time drops to **O(n·amount)**.

## Bottom-up table

`ways[i][a]` = number of combinations of `a` using only the first `i` coin values.

1. `ways[0][0] = 1` (the empty combination), every other `ways[0][a] = 0`.
2. `ways[i][a] = ways[i - 1][a] + ways[i][a - coin]`, where the second term is only added when `a ≥ coin`.
3. Return `ways[n][amount]`.

The cell above means *no more of this coin*; the cell `coin` steps to the left **in the same row** means *at least one more of this coin*. For `amount = 6, coins = [1, 3, 4]`:

```
        0  1  2  3  4  5  6
{ }     1  0  0  0  0  0  0
{1}     1  1  1  1  1  1  1
{1,3}   1  1  1  2  2  2  3
{1,3,4} 1  1  1  2  3  3  4
```

## Space optimization: one row, and why the loop order matters

Each row reads the row above at the same column and itself further left, so one array is enough:

```java
int[] dp = new int[amount + 1];
dp[0] = 1;
for (int coin : coins) {
    for (int a = coin; a <= amount; a++) {
        dp[a] += dp[a - coin];
    }
}
return dp[amount];
```

Before the update, `dp[a]` still holds the value from the previous coin (the cell above). `dp[a - coin]` has already been updated for this coin (the cell to the left).

**The coin loop must be the outer loop.** If you loop over amounts outside and coins inside, every amount may end with any coin at every step, which counts *sequences*: for `amount = 4, coins = [1, 3]` you'd get `1+3` and `3+1` separately and return 3 instead of 2. That swapped version answers a different problem (counting ordered ways).

## Complexity

- **Time:** O(n·amount). Each cell does one or two additions.
- **Space:** O(n·amount) for the table, O(amount) for the single row.

## Pitfalls

- **Loop order:** coins outside, amounts inside. Swapping them counts permutations.
- **Same row, not the row above:** `ways[i][a - coin]` lets the coin be reused. Reading `ways[i - 1][a - coin]` would allow each coin at most once.
- **Amount 0:** the answer is 1, the empty combination, not 0.
- **Overflow:** intermediate cells can exceed the final answer. Java `int` addition wraps around consistently, so as long as the final answer fits, it comes out right, but don't compare intermediate values against anything.
