## How it works

1. For every start `i` and every end `j ≥ i`, call `isPalindrome(s, i, j)`.
2. `isPalindrome` walks `left` and `right` inward from the two ends and returns `false` at the first pair of different characters, or `true` once they meet.
3. If `s[i..j]` is a palindrome and its length `j − i + 1` beats `bestLength`, remember `bestStart = i` and `bestLength`. Return `s.substring(bestStart, bestStart + bestLength)`.

## Complexity

- **Time:** O(n³). There are about n²/2 substrings, and a check can take up to n/2 comparisons. On 10⁴ copies of one letter every check runs to the middle, about 8·10¹⁰ comparisons. The stress tests, 10⁴ a's with one other letter, still need about 6·10¹⁰.
- **Space:** O(1). Only the indices and the best so far.

## Compared with the best approach

It's the definition written as code, so it's a fine first answer to say out loud. The waste is that palindromes are nested: once the ends of `s[i..j]` match, its check repeats, comparison for comparison, the whole check of `s[i + 1..j − 1]`, which is also checked on its own. Expanding around a middle discovers `s[i + 1..j − 1]` and then `s[i..j]` in one walk, one new comparison per step, and stops at the first mismatch for good.
