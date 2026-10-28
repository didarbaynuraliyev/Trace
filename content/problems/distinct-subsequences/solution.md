## Intuition

Focus on one letter of `s` at a time. A way of spelling `t` either **skips** that letter or **uses** it to stand for one letter of `t`. The two groups don't overlap, so their counts add up. Using the letter is only possible when it equals the letter of `t` it would stand for.

## Brute force: plain recursion, exponential

Let `count(i, j)` be the number of ways `s[i..]` spells `t[j..]`:

- `j == n`: all of `t` is spelled, so return 1.
- `i == m`: `s` ran out first, so return 0.
- Otherwise return `count(i + 1, j)` (skip `s[i]`), plus `count(i + 1, j + 1)` if `s[i] == t[j]` (use it).

Every matching letter splits the search in two, and the same `(i, j)` pairs are solved again and again. With `s = "aaaaa…"` the number of calls grows like `2^m`, and tests where many partial spellings fail at the very end make it hopeless for `m = 1000`.

## Memoization: O(m · n)

There are only `(m + 1) · (n + 1)` different `(i, j)` pairs. Store each `count(i, j)` in a table the first time it is computed, and every later call becomes a lookup. Time drops to O(m · n), with O(m · n) space for the table plus the recursion stack.

## Bottom-up table over prefixes

The same recurrence works on prefixes, and filling it in order removes the recursion. Let `ways[i][j]` be the number of ways the first `i` letters of `s` spell the first `j` letters of `t`:

1. `ways[i][0] = 1` for every `i`: the empty prefix of `t` is spelled by picking nothing.
2. `ways[0][j] = 0` for `j > 0`: no letters of `s`, nothing to pick.
3. For `i, j ≥ 1`: start from `ways[i-1][j]` (skip `s[i-1]`). If `s[i-1] == t[j-1]`, add `ways[i-1][j-1]` (use it).
4. Return `ways[m][n]`.

With `s = "banana"` and `t = "ban"`: the row for the second `a` and the column for `a` read `ways[3][2] = 1` (skip it, keep the first `a`) plus `ways[3][1] = 1` (use it), so the cell is 2. The final cell is 3.

## Space optimization: one row

Row `i` reads only row `i - 1`. Keep one array `ways[0..n]` and, for each letter of `s`, update `j` from `n` down to 1: `if (s[i-1] == t[j-1]) ways[j] += ways[j-1]`. Going right to left matters, because `ways[j-1]` must still hold the previous row's value when `ways[j]` reads it.

## Complexity

- **Time:** O(m · n). Every cell is filled once in O(1).
- **Space:** O(m · n) for the full table, or O(n) with the one-row version.

## Pitfalls

- **Base column.** `ways[i][0]` must be 1, including `ways[0][0]`. Leaving it at 0 makes every count 0.
- **Row direction in the 1-D version.** Updating left to right reuses the current row's value and counts a letter of `s` twice.
- **Intermediate counts can be huge** even when the final answer is small. For example, many ways to spell the first half of `t` may all die later. Java `int` arithmetic wraps around, and because the final answer fits, the wrapped result is still exact. Floating point is not: never use `double` here.
- **Upper and lower case differ.** `'A'` and `'a'` are different letters.
