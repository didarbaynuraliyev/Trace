## Intuition

The hard part is not counting, it is counting each combination **once**. If you build sequences coin by coin, `3 + 1 + 1`, `1 + 3 + 1` and `1 + 1 + 3` are three sequences but one combination.

The fix is to decide the coin values one at a time, in a fixed order: first how many of `coins[0]`, then how many of `coins[1]`, and so on. Every combination then has exactly one way to be built.

That gives a clean split for "combinations of amount `a` using the first `i` coin values", written `ways[i][a]`:

- combinations that use **no** coin of value `coins[i - 1]`: the same as using only the first `i - 1` values, `ways[i - 1][a]`;
- combinations that use **at least one**: remove one copy, and what's left is a combination of `a - coins[i - 1]` that may still use this coin, `ways[i][a - coins[i - 1]]`.

For `amount = 6, coins = [1, 3, 4]` the table is:

```
        0  1  2  3  4  5  6
{ }     1  0  0  0  0  0  0
{1}     1  1  1  1  1  1  1
{1,3}   1  1  1  2  2  2  3
{1,3,4} 1  1  1  2  3  3  4
```

Each cell reads only the cell above it and a cell further left in its own row. So the rows never need to exist side by side.

## One rolling row, coins in the outer loop

```java
int[] ways = new int[amount + 1];
ways[0] = 1;
for (int coin : coins) {
    for (int a = coin; a <= amount; a++) {
        ways[a] += ways[a - coin];
    }
}
return ways[amount];
```

1. `ways[0] = 1` and every other count 0: the row for "no coins allowed yet".
2. For each coin, sweep `a` upward from `coin` to `amount` and add `ways[a - coin]` to `ways[a]`. Before the update, `ways[a]` still holds the previous coin's count (the cell above: no coin of this value). `ways[a - coin]` has already been updated for this coin (the cell to the left: at least one).
3. Amounts below `coin` can't use it, so they keep the previous row's counts.
4. Return `ways[amount]`.

The single row goes through exactly the rows of the table above: `1 0 0 0 0 0 0`, then `1 1 1 1 1 1 1` after coin 1, `1 1 1 2 2 2 3` after coin 3 and `1 1 1 2 3 3 4` after coin 4.

**The coin loop must be the outer loop.** If you loop over amounts outside and coins inside, every amount may end with any coin at every step, which counts *sequences*: for `amount = 4, coins = [1, 3]` you'd get `1+3` and `3+1` separately and return 3 instead of 2. That swapped version answers a different problem (counting ordered ways).

## Complexity

- **Time:** O(n·amount). One addition per coin and amount.
- **Space:** O(amount). One row of `amount + 1` counts instead of the whole table.

## Pitfalls

- **Loop order:** coins outside, amounts inside. Swapping them counts permutations.
- **Sweep upward:** going from `amount` down to `coin` would read `ways[a - coin]` before this coin was added to it, so each coin could be used at most once. That is the 0/1 version of the problem, as in Target Sum.
- **Amount 0:** the answer is 1, the empty combination, not 0.
- **Overflow:** intermediate counts can exceed the final answer. Java `int` addition wraps around consistently, so as long as the final answer fits, it comes out right, but don't compare intermediate values against anything.
