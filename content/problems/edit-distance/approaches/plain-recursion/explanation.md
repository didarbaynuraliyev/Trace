## How it works

1. `solve(i, j)` is the fewest edits that turn the first `i` letters of `word1` into the first `j` letters of `word2`. If `i == 0`, insert all `j` letters; if `j == 0`, delete all `i`.
2. If the last letters match, keep them for free: `solve(i − 1, j − 1)`.
3. Otherwise try all three edits, replace `solve(i − 1, j − 1)`, delete `solve(i − 1, j)` and insert `solve(i, j − 1)`, and return 1 plus the cheapest.
4. The answer is `solve(m, n)`.

## Complexity

- **Time:** O(3^(m+n)). Every mismatch makes three calls and nothing is remembered. `"cart"` → `"chat"` already takes 48 calls for 25 pairs, and `"stone"` → `"tones"` 802 for 36. Two 500-letter words with no letter in common need about 2.3·10³⁸¹.
- **Space:** O(m + n) for the recursion depth.

## Compared with the best approach

It's the intuition written straight down, and it's correct. But the three branches overlap: `solve(i − 1, j − 1)` is reached directly by replace, and again through delete-then-insert and insert-then-delete, and each arrival redoes its whole subtree. There are only (m + 1) · (n + 1) different questions, and the best approach answers each one once, in a loop over a single row.
