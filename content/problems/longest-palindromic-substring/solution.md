## Intuition

A palindrome is built in layers: `s[i..j]` is a palindrome exactly when `s[i] == s[j]` and the inside `s[i+1..j-1]` is a palindrome (an empty or one-character inside always is). So every palindrome grows out of a **middle**, one matching pair at a time. For `"banana"`, the middle `n` at index 3 grows into `"ana"` and then into `"anana"`, and stops because the string ends.

A middle is either a single character (odd length) or the gap between two neighbours (even length), which gives `2n − 1` middles in total.

## Brute force: O(n³)

Check every pair `i ≤ j` with a two-pointer scan and keep the longest palindrome. There are about `n²/2` substrings and each check takes up to `n/2` comparisons. On a string like `"aaa…aba…aaa"` most checks run deep before failing, so with `n = 10⁴` this takes far too long.

## Recursion, memoization and a table

The layered rule above is a recurrence: `isPal(i, j) = s[i] == s[j] && isPal(i + 1, j − 1)`. Called directly for every pair it repeats the same inner checks again and again. Memoizing `isPal(i, j)` in an `n × n` table means each pair is decided once, in O(1) from its inner pair, for O(n²) time.

The bottom-up version fills `pal[i][j]` by increasing length: length 1 is always true, length 2 is `s[i] == s[i + 1]`, and longer ones read `pal[i + 1][j − 1]`. It runs in O(n²) time but needs an `n × n` boolean table, 100 MB for `n = 10⁴`.

## Expand around every center: O(1) space

Look at which table cells the recurrence actually chains together: `(i, j)`, `(i + 1, j − 1)`, `(i + 2, j − 2)`… all share the same middle. Instead of storing the table, walk each of those chains directly:

1. For every index `c`, call `expand(c, c)` (odd) and `expand(c, c + 1)` (even).
2. `expand` moves `left` one step left and `right` one step right while both are inside the string and `s[left] == s[right]`. When it stops, the palindrome is `s[left + 1 .. right − 1]`, of length `right − left − 1`.
3. If the longer of the two results beats the best so far, store its length and its start, `c − (length − 1) / 2`.

The first mismatch around a middle ends that chain for good: a longer palindrome with the same middle would need that mismatched pair to match.

## Complexity

- **Time:** O(n²). There are `2n − 1` middles and each expansion takes at most `n/2` steps. Random text is much faster in practice because most expansions stop immediately.
- **Space:** O(1) beyond the returned substring.

## Pitfalls

- **Even-length palindromes.** Expanding only from single characters never finds `"abba"`. Each index needs both an odd and an even expansion.
- **Off-by-one on the way back.** When the loop stops, `left` and `right` already point one step *outside* the palindrome, so its length is `right − left − 1`, not `right − left + 1`.
- **The start formula.** `c − (length − 1) / 2` works for both kinds: for odd `length = 2k + 1` it gives `c − k`, for even `length = 2k` (middle between `c` and `c + 1`) it gives `c − k + 1`.
- **Case matters.** `'N'` and `'n'` are different characters, so `"Noon"` is not a palindrome, but `"oo"` is.
