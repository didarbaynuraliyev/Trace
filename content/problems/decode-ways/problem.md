A message written in capital letters was encoded by replacing every letter with its position in the alphabet (`A → 1`, `B → 2`, …, `Z → 26`) and then gluing the numbers together with no separators. You receive only the resulting digit string `s`.

Since the separators are gone, one string can come from several messages. Count the ways to cut `s` into consecutive pieces so that **every piece is a valid letter code**. A piece is valid when it is a number from `1` to `26` written without a leading zero, so `"0"`, `"04"` and `"31"` are not valid pieces.

Return the number of ways. If `s` can't be cut into valid pieces at all, return `0`.

### Constraints

- `1 ≤ s.length ≤ 100`
- `s` contains only the digits `0`–`9` and may start with `0`.
- The answer fits in a 32-bit signed integer.

### Follow-up

Can you count the decodings in one pass using only O(1) extra memory?
