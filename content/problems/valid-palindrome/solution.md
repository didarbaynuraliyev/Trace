## Intuition

A palindrome is a mirror: the first meaningful character must equal the last one, the second must equal the second to last, and so on. Spaces and punctuation don't take part, so instead of deleting them we can simply step over them while comparing mirrored positions.

## Brute force: O(n) time, O(n) space

Build a new string from the letters and digits of `s`, lowercased, then compare it with its reverse. For `"Was it a rat I saw?"` the cleaned string is `wasitaratisaw`, which equals its reverse. This is linear, but it allocates two extra strings of up to `n` characters.

## Two pointers from both ends

Put `l` on the first character and `r` on the last, and walk them toward each other:

1. While `s[l]` is not a letter or digit, move `l` right. Do the same for `r`, moving left. Both loops also check `l < r`.
2. Compare `s[l]` and `s[r]` after lowercasing. A mismatch means the mirror is broken: return `false`.
3. Otherwise this pair is fine; move both pointers one step inward.

When the pointers meet or cross, every mirrored pair has matched, so return `true`. A single character left in the middle has no partner and can't break the symmetry.

## Complexity

- **Time:** O(n). Each pointer only moves inward, so together they visit each character at most once.
- **Space:** O(1). Only two indices.

## Pitfalls

- **The underscore is not a letter or digit.** A regex like `\w` keeps `_`, so `"a_"` would wrongly become `"a_"` instead of `"a"`.
- **Guard the skipping loops with `l < r`.** For a string of only punctuation such as `".,!"`, an unguarded loop runs off the end of the string.
- **Ignore case, not the difference between letters and digits.** `'A'` and `'a'` match, but `'9'` and `'z'` never do.
