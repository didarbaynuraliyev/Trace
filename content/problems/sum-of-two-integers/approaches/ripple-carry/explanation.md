## How it works

This is a ripple-carry adder, the circuit that adds numbers in hardware, run one column at a time:

1. `sum = 0` and `carry = 0`. `mask` starts at `1` (bit 0) and moves one bit left each round. After bit 31 the 1 shifts out and `mask` becomes 0, which ends the loop after exactly 32 rounds without needing `++`.
2. `x` and `y` are the bits of `a` and `b` in the current column.
3. A full adder on three bits: `bit = x ^ y ^ carry` is the column's digit, and `carry = (x & y) | (carry & (x ^ y))` is 1 when at least two of the three bits are 1.
4. If `bit` is 1, `sum |= mask` sets it in `sum`.

The carry out of bit 31 is dropped, exactly as Java's `int` addition drops it, so negative numbers need no special case.

## Complexity

- **Time:** O(1): always exactly 32 rounds, one bit per round.
- **Space:** O(1).

## Compared with the best approach

Both are constant time for 32-bit `int`s, and both use only bit operators. The difference is how much one round does. The ripple adder handles one column per round, so it always runs all 32, even for 7 + 5, where 28 of the columns are 0 + 0. The XOR/AND loop adds all 32 columns at once with `a ^ b` and moves every carry at once with `(a & b) << 1`, so it stops as soon as no carries are left: 3 rounds for 7 + 5, 2 for −4 + −6, and 32 only when a carry has to travel the full width, as in −1 + 1. It never needs more rounds than the ripple adder has columns, and each of its rounds is 3 word operations. The ripple adder is still the clearest way to see why XOR gives the digit and AND gives the carry.
