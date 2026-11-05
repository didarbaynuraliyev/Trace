## How it works

1. For every start `i` and every end `j ≥ i`, call `isPalindrome(s, i, j)`.
2. `isPalindrome` walks `left` and `right` inward from the two ends and returns `false` at the first pair of different letters, or `true` once they meet.
3. Every `true` adds 1 to `count`. Return `count`.

## Complexity

- **Time:** O(n³). There are n·(n + 1)/2 substrings, about 5·10⁷ at `n = 10⁴`, and a check can take up to n/2 comparisons. On one letter repeated, like the first stress test, every substring is a palindrome and every check runs to the middle: about 8·10¹⁰ comparisons.
- **Space:** O(1). Only the indices and the count.

## Compared with the best approach

It's the problem statement turned into code, and it's correct. But palindromes are nested: once the ends of `s[i..j]` match, its check repeats, comparison for comparison, the whole check of `s[i + 1..j − 1]`, which is also checked on its own. Expanding around a middle finds `s[i + 1..j − 1]` and then `s[i..j]` in one walk, one new comparison per palindrome, and its first mismatch ends that middle for good.
