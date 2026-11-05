## How it works

1. A string of length `n` has `n − 1` gaps between letters, and each gap is either a cut or not, so every split is a number `mask` from `0` to `2ⁿ⁻¹ − 1`: bit `end` set means "cut after `s[end]`".
2. For each `mask`, walk `end` from `0` to `n − 1` and close a piece with `s.substring(start, end + 1)` at every cut and at the last letter. That builds `parts`, the whole split.
3. Only then does `allPalindromes` check the pieces, two pointers per piece, and stop at the first one that fails. Splits that pass go into `result`.

## Complexity

- **Time:** O(n · 2ⁿ), on every input: all `2ⁿ⁻¹` splits are built in full, about `n/2` pieces each, before anything is checked. For `"qwertyuiopasdfgh"` that is 32,768 splits and 278,528 pieces to keep a single split.
- **Space:** O(n) for the split being built, not counting the output.

## Compared with the best approach

Both have the same worst case, because for `"aaaa…"` every split is valid and must be output anyway. The difference is everywhere else: backtracking only extends a split with a piece that is already a palindrome, so a bad first piece kills every split that starts with it, and its work follows the number of valid splits. On `"qwertyuiopasdfgh"` it makes 17 calls where this tries all 32,768 masks. The bitmask view is still a handy way to enumerate splits, and it is fine when `n` is small or when you really do need every split, palindromic or not.
