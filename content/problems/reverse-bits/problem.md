You are given an integer `n`. Look at it as a pattern of exactly **32 bits** and reverse the order of those bits: bit 0 trades places with bit 31, bit 1 with bit 30, and so on. Return the reversed pattern.

**About negative numbers.** Java has no unsigned `int`, so the input and the output are ordinary Java `int`s that simply hold a 32-bit pattern. Whenever bit 31 (the leftmost bit) of a pattern is `1`, Java reads that pattern as a negative number in two's complement. That is why some inputs and expected outputs are negative. For instance, a `1` followed by 31 zeros is printed as `-2147483648`. Treat every value purely as its 32 bits: the sign is only how Java prints the pattern.

### Constraints

- `n` is any 32-bit integer: `-2³¹ ≤ n ≤ 2³¹ − 1`.

### Follow-up

If this function were called millions of times, how could you make each call faster?
