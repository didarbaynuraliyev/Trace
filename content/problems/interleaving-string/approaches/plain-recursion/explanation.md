## How it works

1. If `s1.length() + s2.length() != s3.length()`, return `false`.
2. `can(i, j)` asks whether the rest of `s3` can be built once `i` letters of `s1` and `j` letters of `s2` are used. At that point exactly `i + j` letters of `s3` are built, so the next one is `s3[k]` with `k = i + j`.
3. If both strings are used up, return `true`. Otherwise, if `s1[i]` matches `s3[k]` and `can(i + 1, j)` succeeds, return `true`. Else try `s2[j]` and `can(i, j + 1)`.
4. The answer is `can(0, 0)`.

## Complexity

- **Time:** O(2^(m+n)). Whenever both strings offer the letter `s3` needs, the call branches, and nothing is remembered. With `s1 = s2 =` 100 `a`s and `s3 =` 199 `a`s and a `b`, every split of the `a`s is tried before the `b` rejects it: about 2.7·10⁵⁹ calls.
- **Space:** O(m + n) for the recursion, one call per letter of `s3`.

## Compared with the best approach

It's the greedy idea repaired by trying both options, and it's correct. But the branches meet again: `can(1, 1)` is reached by taking from `s1` then `s2`, or from `s2` then `s1`, and every arrival redoes its whole subtree. There are only (m + 1)·(n + 1) different pairs, and the best approach answers each one once, in a loop over a single row. On inputs where the first choice usually works, the recursion finishes fast, which is why it can look fine on small examples.
