You are given an integer `amount` and an array `coins` of **distinct** coin values. You have an unlimited supply of every coin.

Return the number of different **combinations** of coins whose values add up to exactly `amount`. A combination only says how many coins of each value are used, so the order of the coins doesn't matter: `1 + 2` and `2 + 1` are the same combination. If no combination works, return `0`. An `amount` of `0` is paid by the empty combination, so the answer is `1`.

### Constraints

- `1 ≤ coins.length ≤ 300`
- `1 ≤ coins[i] ≤ 5000`, and all values in `coins` are distinct.
- `0 ≤ amount ≤ 5000`
- The answer fits in a 32-bit signed integer.
