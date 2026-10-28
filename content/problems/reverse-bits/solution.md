## Intuition

Think of two shift registers side by side. Each round, take the bit at the right end of `n` and push it into `result` from the right, while everything already in `result` moves one step left. The first bit you take gets pushed left in each of the 31 later rounds, so it ends at bit 31. The second ends at bit 30, and so on. That is exactly the mirror image.

```
n = …0110 (6)
round 1: take 0 → result = 0
round 2: take 1 → result = 01
round 3: take 1 → result = 011
…29 more rounds shift 011 to the top: 0110 0000 … 0000 = 1610612736
```

## Brute force

Turn `n` into a 32-character binary string padded with zeros, reverse the string and parse it back with `Integer.parseUnsignedInt(s, 2)`. It works, but it allocates strings and hides the bit logic the interviewer wants to see. It is still O(32).

## Shift out, shift in

1. `result = 0`.
2. Repeat 32 times:
   - `result = (result << 1) | (n & 1)` makes room and copies the lowest bit of `n`.
   - `n >>>= 1` brings the next bit of `n` to the bottom.
3. Return `result`.

Java's `int` holds exactly 32 bits, so a 1 that reaches bit 31 makes `result` negative. That's correct: the judge compares the pattern, and Java prints that pattern as a negative number.

For the follow-up, swap halves with masks: first the two 16-bit halves, then the bytes inside each half, then the nibbles, the pairs and the single bits. That is 5 steps instead of 32. Another option is to precompute the reversal of every byte and combine four table lookups.

## Complexity

- **Time:** O(1). Always exactly 32 rounds.
- **Space:** O(1).

## Pitfalls

- **Loop exactly 32 times, not `while (n != 0)`.** For `n = 6` that loop would stop after 3 rounds and return `3` instead of shifting the bits all the way to the top.
- **Shift `result` before you add the bit.** `result |= n & 1; result <<= 1;` shifts one time too many, which pushes the first bit out of the top and leaves bit 0 empty.
- **Prefer `>>>` over `>>`.** With exactly 32 rounds, `>>` happens to work too, but with any `while (n != 0)` loop it never terminates for a negative input because it keeps copying the sign bit.
