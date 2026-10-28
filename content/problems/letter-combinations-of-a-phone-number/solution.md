## Intuition

Every answer has exactly one letter per digit, in order, so the answers are the leaves of a tree: level `i` branches on the letters of `digits[i]`. For `"47"` the root has branches `g`, `h`, `i`, and each of those has `p`, `q`, `r`, `s`, giving 12 leaves. Backtracking is a depth-first walk of that tree with a single shared buffer for the current path.

## Brute force

A hard-coded nest of loops works for a fixed length but not for an arbitrary one. An iterative alternative keeps a list of partial strings and, for each digit, replaces it with every string extended by every letter. It has the same O(n · 4ⁿ) cost but builds many intermediate strings.

## Backtracking over digits

1. If `digits` is empty, return an empty list. (Without this check the recursion would record the empty string as an answer.)
2. `backtrack(index, path)`:
   - If `index == digits.length()`, add `path.toString()` to the answer.
   - Otherwise, for each letter on the key `digits[index]`: append it, recurse with `index + 1`, then delete the last character.

A `StringBuilder` with append/delete is the "choose / un-choose" step. Only complete strings are converted to `String`.

## Complexity

- **Time:** O(n · 4ⁿ). There are at most `4ⁿ` leaves (keys 7 and 9 have four letters), and building each string costs O(n).
- **Space:** O(n) for the recursion and the builder, not counting the output.

## Pitfalls

- **Empty input must return `[]`,** not `[""]`.
- **Undo the append** after the recursive call, or later strings keep stale letters.
- **The keypad has uneven keys:** `7` and `9` have four letters, the others three. Store the letters in an array indexed by digit instead of computing them.
