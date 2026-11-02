## How it works

1. `lcs(i, j)` is the answer for the first `i` letters of `text1` and the first `j` letters of `text2`. If either prefix is empty, it's 0.
2. If the last letters match, pair them: `lcs(i, j) = lcs(i − 1, j − 1) + 1`.
3. Otherwise one of them is left out, so try both: `lcs(i, j) = max(lcs(i − 1, j), lcs(i, j − 1))`.
4. The answer is `lcs(m, n)`.

## Complexity

- **Time:** O(2^(m+n)). Every mismatch makes two calls, and nothing is remembered. With no letter in common, `lcs(m, n)` makes 2·C(m + n, m) − 1 calls: 39 for `"cat"` and `"dog"`, about 4·10⁵⁹⁹ for two 1000-letter strings.
- **Space:** O(m + n) for the recursion depth.

## Compared with the best approach

It's the intuition turned straight into code, and it's correct. But the two branches overlap almost completely: `lcs(i − 1, j − 1)` can be reached through `lcs(i − 1, j)` and through `lcs(i, j − 1)`, and each repeat redoes its whole subtree. There are only (m + 1)·(n + 1) different questions, and the best approach answers each one once, in a loop.
