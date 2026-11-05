## How it works

1. Fill `palindrome[lo][hi]` for every `lo ≤ hi`, with `lo` running from the end of the string to the start: `s[lo..hi]` is a palindrome when its end letters match and its inside `s[lo + 1..hi − 1]` is a palindrome (or is shorter than two letters). The inside's row is filled first, so it is always ready.
2. Run the same backtracking as the best approach: `backtrack(start, parts)` tries each `end` from `start`, but asks the table instead of walking two pointers, then cuts the piece, recurses with `end + 1` and removes it.

## Complexity

- **Time:** O(n · 2ⁿ). The table costs O(n²) once, and each check becomes O(1), but there can still be `2ⁿ⁻¹` splits to cut and copy: 32,768 of them, 278,528 pieces in total, for sixteen a's.
- **Space:** O(n²) for the table, plus O(n) for the recursion and the current pieces, not counting the output.

## Compared with the best approach

The table removes the repeated two-pointer checks. That pays off on strings full of palindromes: for sixteen a's the 136 table cells replace 43,682 character comparisons. It does not change the bound, though, because copying the answers dominates, and it needs n² memory where the two-pointer check needs none. On strings with few palindromes it even does more work, 136 comparisons for `"qwertyuiopasdfgh"` against 120. The table is the right tool when the same substrings are queried over and over, as in Palindrome Partitioning II (fewest cuts), where there is no exponential output to hide its benefit.
