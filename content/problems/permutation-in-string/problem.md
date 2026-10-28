You are given two strings, `s1` and `s2`. Decide whether some **rearrangement of `s1`** appears in `s2` as a block of consecutive characters.

In other words, return `true` if `s2` has a substring of length `s1.length` that uses exactly the same letters as `s1`, each the same number of times. Otherwise return `false`.

### Constraints

- `1 ≤ s1.length ≤ 2·10⁵`
- `1 ≤ s2.length ≤ 2·10⁵`
- Both strings consist of lowercase English letters.

### Follow-up

Comparing `s1` against every window from scratch costs O(n · m). Can you update the comparison in O(1) as the window moves?
