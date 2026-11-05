## Intuition

Read the string from the left. Whatever the split is, its first piece is some prefix `s[0..end]`. If that prefix is a palindrome, the rest of the split is any palindrome split of `s[end + 1..]`, which is the same problem on a shorter string. If the prefix is not a palindrome, no split can start with it, and that whole branch is pruned immediately.

So the search tries every possible first piece, keeps the palindromic ones, and recurses on the remainder. When the remainder is empty, the pieces collected along the way form one answer.

## Backtracking on the next piece

1. `backtrack(start, parts)` splits `s[start..]`.
2. If `start == s.length()`, store a copy of `parts`.
3. For `end` from `start` to `n − 1`:
   - If `s[start..end]` is not a palindrome, **continue**.
   - Append `s.substring(start, end + 1)`, recurse with `end + 1`, then remove the piece.
4. `isPalindrome(lo, hi)` walks two pointers inwards and fails at the first mismatching pair.

For `"noon"`: `n | o | o | n` comes first, then backing up turns `o | o` into `oo`, giving `n | oo | n`. The first-piece candidates `no` and `noo` fail, and `noon` succeeds on its own.

## Complexity

- **Time:** O(n · 2ⁿ). There are at most `2ⁿ⁻¹` splits, and the palindrome checks and copies along each one cost O(n).
- **Space:** O(n) for the recursion and the current pieces, not counting the output.

## Pitfalls

- **Off-by-one in `substring`:** the piece is `s.substring(start, end + 1)`, because the end index is exclusive.
- **Store a copy** of `parts`, not the shared list.
- **Precomputing palindromes** with a table `palindrome[lo][hi]` removes the repeated two-pointer checks at the cost of O(n²) memory. It helps on strings full of palindromes but does not change the exponential bound, because the output itself can be exponential.
