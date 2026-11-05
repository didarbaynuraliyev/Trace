## How it works

1. Same search: `canSplit(start)` tries every word that matches at `start` and recurses on the rest.
2. `memo` is a `Boolean[]` with one slot per start, `null` until that start has been explored. Before exploring, return `memo[start]` if it's set.
3. Store `true` as soon as one word leads to a full split, or `false` once every word has failed.

## Complexity

- **Time:** O(n · D · L). Each start is explored once and checks all `D` words, and `startsWith` compares up to `L` letters: up to 300 · 1000 · 20 = 6·10⁶ letter comparisons at the limits.
- **Space:** O(n) for the memo and the recursion depth. It needs no hash set.

## Compared with the best approach

It removes the exponential blowup and is accepted easily. But every start walks the whole dictionary, so the work grows with `D`, while the best approach only tries the at most `L` possible word lengths at each position and looks each piece up in a hash set: O(n · L²), about 300 · 20² = 1.2·10⁵ at the limits. The memo does save the hash set, so for a short dictionary it's a fine choice, and it's the usual stepping stone from plain recursion to the table.
