You have an unlimited supply of coins of each value listed in `coins`, and you need to pay exactly `amount`.

Return the **smallest number of coins** whose values add up to `amount`. A value may be used as many times as you like. If no combination of coins adds up to `amount`, return `-1`. Paying `0` takes no coins.

### Constraints

- `1 ≤ coins.length ≤ 12`
- `1 ≤ coins[i] ≤ 2³¹ − 1`
- `0 ≤ amount ≤ 10⁴`

### Follow-up

Picking the largest coin that still fits works for everyday currencies, but not for every set of values. Can you find an approach that is always correct and runs in O(amount · coins.length)?
