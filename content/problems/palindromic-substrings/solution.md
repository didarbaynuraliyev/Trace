## Intuition

Palindromes come in layers: `s[i..j]` is a palindrome exactly when `s[i] == s[j]` and its inside `s[i+1..j-1]` is a palindrome (an empty or single-character inside always is). So all palindromes that share a middle form a chain, each one the previous plus a matching pair around it. For `"abba"` the middle gap between the two b's gives `"bb"` and then `"abba"`.

Every palindrome has exactly one middle: a character for odd lengths, or the gap between two neighbours for even lengths. That gives `2n − 1` middles, and every palindrome is found from exactly one of them, so nothing is counted twice.

## Expand around every center

The rule links `(i, j)` to `(i + 1, j − 1)`, then to `(i + 2, j − 2)`…: every pair in one chain shares one middle. A table of all pairs would store those chains. Instead, walk each chain directly from its middle:

1. For every index `c`, expand from `(c, c)` (odd) and from `(c, c + 1)` (even).
2. While `left` and `right` are inside the string and `s[left] == s[right]`, the substring `s[left..right]` is a palindrome: count it, then move `left` left and `right` right.
3. The first mismatch ends the chain: every longer substring with the same middle contains that mismatched pair.

For short strings the animation also draws the `i × j` table, to show which pairs the walks decide: each ✓ is one counted palindrome. The algorithm itself never stores it.

## Complexity

- **Time:** O(n²). Each of the `2n − 1` middles expands at most `n/2` times. Every step except the last one around each middle finds a palindrome, so the work is O(n + answer). Manacher's algorithm counts in O(n) even when the answer is about n²/2, by reusing palindromes mirrored inside a longer one, at the cost of much trickier code.
- **Space:** O(1).

## Pitfalls

- **Forgetting even middles.** Odd expansions alone miss `"bb"` and `"abba"`. Both expansions are needed for every index.
- **Counting text instead of positions.** `"eeee"` has 10 palindromic substrings, not 4 distinct strings. Every position counts separately.
- **Don't count the stopping step.** Count inside the loop, once per successful comparison. Counting after the loop adds a phantom palindrome for every middle.
- **Overflow.** The answer is at most `n(n + 1)/2`, about 5·10⁷ for `n = 10⁴`, which fits in an `int`.
