## How it works

1. `dp[i]` is the number of decodings of the first `i` digits, and `dp[0] = 1` for the empty prefix.
2. For `i = 1 … n`: if `s[i-1]` isn't `'0'`, add `dp[i-1]` (the last letter is one digit). If `i ≥ 2` and `two = s[i-2..i)` is between 10 and 26, add `dp[i-2]` (the last letter is two digits).
3. Return `dp[n]`. For `"2326"` the table is `[1, 1, 2, 2, 4]`.

## Complexity

- **Time:** O(n). One pass, constant work per digit.
- **Space:** O(n) for the `n + 1` counts.

## Compared with the best approach

It does exactly the same additions in the same order, so it's just as fast. But once `dp[i]` is filled, `dp[i - 2]` is never read again, so the table keeps n + 1 counts when two would do. The best approach keeps those two in `twoBack` and `oneBack` and slides them along, which gives the O(1) memory the follow-up asks for. The table is still a fine first version: every count stays visible, which makes the recurrence easy to check by hand.
