## How it works

1. Same recurrence: `fewest(left)` is 1 plus the smallest `fewest(left - coin)` over the coins `≤ left`, `fewest(0) = 0`, and `-1` when no coin leaves a payable amount.
2. Keep a `memo` of `amount + 1` ints. Java fills it with 0, and every amount above 0 needs at least one coin or is impossible (`-1`), so 0 safely means "not worked out yet". Slot 0 is never used, because `left == 0` is the base case.
3. Before working out `fewest(left)`, check `memo[left]`. If it's set, return it. Otherwise compute `best`, store it, and return it.

## Complexity

- **Time:** O(amount · k). Each amount is worked out once by trying the `k` coins, and every repeat is an O(1) lookup.
- **Space:** O(amount) for the memo, plus the call stack, which can be `amount` calls deep (10⁴ with a coin of 1).

## Compared with the best approach

It's accepted and does the same O(amount · k) work as the table, so it's the natural fix once you see the repeated leftovers. The extra cost is the call stack: one nested call per coin paid, up to 10⁴ deep. The recursion only ever asks about smaller amounts, so a loop that fills the amounts from 0 upward gets the same answers with no recursion at all.
