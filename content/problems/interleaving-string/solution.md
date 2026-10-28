## Intuition

Build `s3` letter by letter. Each next letter must be the next unused letter of `s1` or the next unused letter of `s2`. When both match, a greedy choice can fail: for `s1 = "aab"`, `s2 = "axy"`, `s3 = "aaxaby"`, taking both leading `a`s from `s1` leaves `b` and `axy` against `xaby`, which is stuck.

The key observation: if you have used `i` letters of `s1` and `j` letters of `s2`, you have matched exactly the first `i + j` letters of `s3`. So the pair `(i, j)` describes the situation completely, and there are only `(m + 1)·(n + 1)` such pairs.

## Brute force: plain recursion

```java
boolean can(String s1, String s2, String s3, int i, int j) {
    if (i == s1.length() && j == s2.length()) return true;
    int k = i + j;
    if (i < s1.length() && s1.charAt(i) == s3.charAt(k) && can(s1, s2, s3, i + 1, j)) return true;
    return j < s2.length() && s2.charAt(j) == s3.charAt(k) && can(s1, s2, s3, i, j + 1);
}
```

(after checking that the lengths add up). When many letters match on both sides, this explores every interleaving. With `s1 = s2 = "aaa…a"` (100 each) and `s3 = "aaa…ab"`, that is `C(200, 100)` paths: **exponential** time.

## Memoization

`can(i, j)` depends only on `i` and `j`, because `k = i + j` is fixed by them. Remember each result once it is known, and every pair is solved once: **O(m·n)** time and space.

## Bottom-up table

`dp[i][j]` = the first `i` letters of `s1` and the first `j` letters of `s2` can be merged into the first `i + j` letters of `s3`.

1. If `m + n != s3.length()`, return `false`.
2. `dp[0][0] = true`.
3. For every cell, the last letter `s3[i + j − 1]` came from one of the two strings:
   - from `s1`: `dp[i − 1][j]` is true and `s1[i − 1] == s3[i + j − 1]`;
   - from `s2`: `dp[i][j − 1]` is true and `s2[j − 1] == s3[i + j − 1]`.
4. Return `dp[m][n]`.

Fill row by row so that the cell above and the cell to the left are ready. A `true` cell is a reachable state; the answer is whether the bottom-right corner is reachable by right and down steps, where a down step uses a letter of `s1` and a right step a letter of `s2`.

## Space optimization: one row

Row `i` reads only row `i − 1` (same column) and itself (one to the left). Keep one boolean array of length `n + 1` and update it in place, left to right:

```java
dp[j] = (i > 0 && dp[j] && s1.charAt(i - 1) == s3.charAt(i + j - 1))
     || (j > 0 && dp[j - 1] && s2.charAt(j - 1) == s3.charAt(i + j - 1));
```

Before the update `dp[j]` still holds the value from the row above. That is **O(n)** extra space, and choosing `s2` as the shorter string gives **O(min(m, n))**.

## Complexity

- **Time:** O(m·n). Every cell does two constant-time checks.
- **Space:** O(m·n) for the table, O(n) with a single row.

## Pitfalls

- **Length check first:** without it, `s3.charAt(i + j - 1)` can go out of bounds or an answer with leftover letters can look valid.
- **Use OR, not overwrite:** a cell is true if *either* source works. Assigning the second check's result directly would erase a `true` from the first.
- **Index of the letter:** cell `(i, j)` checks `s3[i + j − 1]`, the last letter of the prefix, not `s3[i + j]`.
- **Greedy fails:** preferring `s1` whenever it matches breaks on inputs like the first example. Both options must stay open.
