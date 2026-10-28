You are given two strings `s` and `t`. Count the ways to spell `t` by picking characters of `s` from left to right: choose positions `i₁ < i₂ < … < iₖ` in `s` so that `s[i₁] s[i₂] … s[iₖ]` equals `t`.

Two ways count as different when they use a different set of positions, even if the letters look the same. Return the number of ways. If `t` can't be spelled at all, return `0`.

The tests are chosen so that the answer fits in a 32-bit signed integer.

### Constraints

- `1 ≤ s.length, t.length ≤ 1000`
- `s` and `t` contain only English letters, and upper and lower case are different letters.
- The answer is at most `2³¹ − 1`.
