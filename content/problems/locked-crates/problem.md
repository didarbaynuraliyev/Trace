A warehouse has `n` crates, numbered `0` to `n - 1`. For crate `i`:

- `locked[i]` tells whether it needs a key. An unlocked crate can be opened by hand.
- `coins[i]` is the number of coins inside.
- `keys[i]` lists the crates whose keys lie inside it.
- `inside[i]` lists the crates packed inside it.

At the start you hold the crates listed in `start`. You may open any crate you hold if it is unlocked or you hold its key. Opening a crate gives you its coins, its keys and the crates packed inside it, and those can then be used in the same way. A key works only on its own crate, and you can't open a crate you don't hold, even if you have its key.

Return the **largest number of coins** you can collect.

### Constraints

- `1 ≤ n ≤ 10⁵`, where `n` is the length of `locked`, `coins`, `keys` and `inside`
- `0 ≤ coins[i] ≤ 10⁴`
- `0 ≤ start.length ≤ n`
- Every number in `keys`, `inside` and `start` is between `0` and `n - 1`.
- Each crate appears at most once across all `inside` lists and `start` together: it is packed inside at most one other crate, or you start with it, or neither.
- Each crate's key appears at most once across all `keys` lists.
