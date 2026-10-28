You are given a string `s`. Count how many of its **substrings** are palindromes, meaning they read the same forwards and backwards.

A substring is a non-empty run of consecutive characters. Substrings at different positions are counted separately, even when they contain the same text: in `"xx"`, each single `x` counts once and `"xx"` counts once, for a total of 3.

### Constraints

- `1 ≤ s.length ≤ 10⁴`
- `s` consists of lowercase English letters.

### Follow-up

Checking every substring separately costs O(n³). Can you count them in O(n²) time with O(1) extra memory?
