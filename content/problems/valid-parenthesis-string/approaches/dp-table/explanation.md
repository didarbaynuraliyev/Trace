## How it works

1. `dp[i][open]` is true when some reading of the first `i` characters leaves exactly `open` brackets unclosed, without ever closing a bracket that isn't open. `dp[0][0] = true`.
2. For each character `c = s[i]` and each `open` with `dp[i][open]` true: `'('` sets `dp[i + 1][open + 1]`, `')'` sets `dp[i + 1][open - 1]` when `open > 0`, and `'*'` sets all three of `open + 1`, `open` and `open - 1`.
3. The answer is `dp[n][0]`: some reading of the whole string leaves nothing open.

## Complexity

- **Time:** O(n²). Row `i` has `i + 1` possible counts, so the loops check about n²/2 cells: 5,050 at `n = 100`.
- **Space:** O(n²) for the `(n + 1) × (n + 1)` table, 10,201 booleans at `n = 100`.

## Compared with the best approach

It is the backtracking with every question `(i, open)` answered once, so it is the natural fix for the blow-up, and it is accepted easily at `n = 100`. But look at any row: its true cells always form one unbroken run, because a star's "nothing" reading fills the gap between `open - 1` and `open + 1`. So a row is fully described by its two ends, and the best approach keeps only those, `lo` and `hi`. Keeping just the previous row would already bring the memory down to O(n); the range brings it to O(1) and the time to O(n).
