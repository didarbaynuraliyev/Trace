You are given an array of strings `strs`. Split it into groups so that two strings end up in the same group **exactly when they are anagrams** of each other, meaning they contain the same letters with the same number of copies, in any order.

Return the list of groups. Every string of `strs` must appear in exactly one group, including repeated strings. The order of the groups and the order of the strings inside each group don't matter.

### Constraints

- `1 ≤ strs.length ≤ 10⁴`
- `0 ≤ strs[i].length ≤ 100`
- `strs[i]` contains only lowercase English letters.

### Follow-up

Comparing every pair of strings is quadratic in `n`. Can you put each string into its group in a single pass?
