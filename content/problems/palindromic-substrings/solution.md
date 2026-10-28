## Intuition

Palindromes come in layers: `s[i..j]` is a palindrome exactly when `s[i] == s[j]` and its inside `s[i+1..j-1]` is a palindrome (an empty or single-character inside always is). So all palindromes that share a middle form a chain, each one the previous plus a matching pair around it. For `"abba"` the middle gap between the two b's gives `"bb"` and then `"abba"`.

Every palindrome has exactly one middle: a character for odd lengths, or the gap between two neighbours for even lengths. That gives `2n − 1` middles, and every palindrome is found from exactly one of them, so nothing is counted twice.

## Brute force: O(n³)

Check all `n(n + 1)/2` substrings with a two-pointer scan and count the palindromes. Each check can take up to `n/2` comparisons. On a string like `"aaaa…a"` every check runs to the end, so with `n = 10⁴` this is around 10¹¹ steps.

## Recursion, memoization and a table

The layered rule is a recurrence: `isPal(i, j) = s[i] == s[j] && isPal(i + 1, j − 1)`. Calling it directly for every pair recomputes the inner pairs over and over. Memoizing `isPal(i, j)` decides each pair once, from its inner pair, in O(1).

Bottom-up, fill `pal[i][j]` by increasing length (length 1 is always true, length 2 is `s[i] == s[i + 1]`, longer ones read `pal[i + 1][j − 1]`) and count the `true` cells. That is O(n²) time and O(n²) memory. The animation draws this table for short strings: each ✓ is one counted palindrome.

## Expand around every center: O(1) space

The table entries the recurrence chains together, `(i, j)`, `(i + 1, j − 1)`, …, all share one middle. Walk each chain directly instead of storing the table:

1. For every index `c`, expand from `(c, c)` (odd) and from `(c, c + 1)` (even).
2. While `left` and `right` are inside the string and `s[left] == s[right]`, the substring `s[left..right]` is a palindrome: count it, then move `left` left and `right` right.
3. The first mismatch ends the chain: every longer substring with the same middle contains that mismatched pair.

## Complexity

- **Time:** O(n²). Each of the `2n − 1` middles expands at most `n/2` times. Every step except the last one around each middle finds a palindrome, so the work is O(n + answer).
- **Space:** O(1).

## Pitfalls

- **Forgetting even middles.** Odd expansions alone miss `"bb"` and `"abba"`. Both expansions are needed for every index.
- **Counting text instead of positions.** `"eeee"` has 10 palindromic substrings, not 4 distinct strings. Every position counts separately.
- **Don't count the stopping step.** Count inside the loop, once per successful comparison. Counting after the loop adds a phantom palindrome for every middle.
- **Overflow.** The answer is at most `n(n + 1)/2`, about 5·10⁷ for `n = 10⁴`, which fits in an `int`.
