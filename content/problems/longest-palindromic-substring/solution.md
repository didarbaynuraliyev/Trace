## Intuition

A palindrome is built in layers: `s[i..j]` is a palindrome exactly when `s[i] == s[j]` and the inside `s[i+1..j-1]` is a palindrome (an empty or one-character inside always is). So every palindrome grows out of a **middle**, one matching pair at a time. For `"banana"`, the middle `n` at index 3 grows into `"ana"` and then into `"anana"`, and stops because the string ends.

A middle is either a single character (odd length) or the gap between two neighbours (even length), which gives `2n − 1` middles in total.

## Expand around every center

The rule links `(i, j)` to `(i + 1, j − 1)`, then to `(i + 2, j − 2)`…: every pair in one chain shares the same middle. A table of all pairs would store those chains. Instead, walk each chain directly from its middle:

1. For every index `c`, call `expand(c, c)` (odd) and `expand(c, c + 1)` (even).
2. `expand` moves `left` one step left and `right` one step right while both are inside the string and `s[left] == s[right]`. When it stops, the palindrome is `s[left + 1 .. right − 1]`, of length `right − left − 1`.
3. If the longer of the two results beats the best so far, store its length and its start, `c − (length − 1) / 2`.

The first mismatch around a middle ends that chain for good: a longer palindrome with the same middle would need that mismatched pair to match.

## Complexity

- **Time:** O(n²). There are `2n − 1` middles and each expansion takes at most `n/2` steps. Random text is much faster in practice because most expansions stop immediately. Manacher's algorithm brings the worst case down to O(n) by reusing palindromes mirrored inside a longer one, at the cost of much trickier code.
- **Space:** O(1) beyond the returned substring.

## Pitfalls

- **Even-length palindromes.** Expanding only from single characters never finds `"abba"`. Each index needs both an odd and an even expansion.
- **Off-by-one on the way back.** When the loop stops, `left` and `right` already point one step *outside* the palindrome, so its length is `right − left − 1`, not `right − left + 1`.
- **The start formula.** `c − (length − 1) / 2` works for both kinds: for odd `length = 2k + 1` it gives `c − k`, for even `length = 2k` (middle between `c` and `c + 1`) it gives `c − k + 1`.
- **Case matters.** `'N'` and `'n'` are different characters, so `"Noon"` is not a palindrome, but `"oo"` is.
