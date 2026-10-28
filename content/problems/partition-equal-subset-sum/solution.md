## Intuition

If the total is odd, there is nothing to do: two equal groups would need half a unit each. If it is even, let `target = total / 2`. A split into two equal groups exists exactly when **some subset adds up to `target`**, because the leftover numbers then add up to `target` as well.

There are 2ⁿ subsets but very few distinct sums: with numbers up to 100 and at most 200 of them, `target ≤ 10⁴`. So instead of listing subsets, track which sums are reachable.

## Brute force: O(2ⁿ)

Recurse over the numbers: for each one, either put it in the group or leave it out, and succeed if the group's sum ever equals `target`. Pruning sums above `target` helps a little, but when the answer is `false` the search still has to try everything. For example, if every number is even and `target` is odd, no subset can ever hit `target`, and with 200 numbers the recursion never finishes.

## Memoization: O(n · target)

The recursion's state is just (index of the next number, sum so far). There are at most `n · (target + 1)` such pairs, so caching the answer for each pair makes the search polynomial. That is 2·10⁶ states at the largest sizes.

## Bottom-up table

Process the numbers one at a time and keep `reachable[s]`, which is true if some subset of the numbers seen so far adds up to `s`.

1. `reachable[0] = true` (the empty subset).
2. For each number `x`, every sum that was reachable without `x` stays reachable, and `s + x` becomes reachable too. So for `sum` from `target` down to `x`: if `reachable[sum - x]`, set `reachable[sum] = true`.
3. Return `reachable[target]`.

The 2-D version of this table has a row per number: row `i` reads only from row `i - 1`. Sweeping a single row **from high to low** makes that row-reuse safe. When we read `reachable[sum - x]`, that smaller cell hasn't been updated for this `x` yet, so it still describes the subsets without `x`. Sweeping upward would let one `x` be used twice: with `x = 3`, `reachable[3]` would be set and then immediately used to set `reachable[6]`.

For `[3, 1, 5, 4, 3]` (`target = 8`) the reachable sums grow like this: `{0}`, then `{0, 3}`, then `{0, 1, 3, 4}`, then `{0, 1, 3, 4, 5, 6, 8}`, and 8 is in.

## Complexity

- **Time:** O(n · target), at most 200 · 10⁴ = 2·10⁶ simple steps.
- **Space:** O(target) for one boolean row.

## Pitfalls

- **Sweep downward.** An upward sweep lets one number be used again and again. `[2, 6]` has target 4: going upward, the 2 sets `reachable[2]` and then `reachable[4]` from it (2 + 2), so it answers `true` even though there is only one 2.
- **Check the parity first.** An odd total is an immediate `false`, and `total / 2` would silently round down otherwise.
- **Numbers larger than `target`.** The loop `sum ≥ x` simply doesn't run for them, which is right: such a number can't be in the group that sums to `target`.
- **A single element can't be split.** `[2]` has target 1, which nothing reaches, so the answer is `false`.
