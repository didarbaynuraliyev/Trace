## How it works

1. `bits = Integer.toBinaryString(n)` writes the pattern as text. It reads `n` as unsigned, so a negative `n` gives all 32 characters, but leading zeros are left out: `6` becomes `"110"`.
2. `padded` puts `32 − bits.length()` zeros in front, so the string has exactly 32 characters and bit 0 is the last one.
3. A `StringBuilder` reverses it, and `toString()` copies the result into `reversed`.
4. `Integer.parseUnsignedInt(reversed, 2)` reads the 32 digits back. It accepts values up to 2³² − 1 and keeps their 32 bits, so a string that starts with `1` comes back as a negative `int`.

## Complexity

- **Time:** O(1). Every step handles at most 32 characters: the padded copy, 16 swaps in `reverse()`, another copy, and 32 parsed digits.
- **Space:** O(1), but every call builds several temporary 32-character strings and a `StringBuilder` buffer.

## Compared with the best approach

Same answer and the same constant bound, but it goes through text: a padded copy, a reversed copy and a parse, where the shift loop does 32 shifts on two `int`s and allocates nothing. It also has two traps of its own. Without the padding, `"110"` reverses to `"011"` = 3 instead of 1610612736. And `Integer.parseInt(reversed, 2)` throws a `NumberFormatException` whenever the reversed string starts with `1`, that is, for every input with bit 0 set, because that value is above 2³¹ − 1. It's a handy way to check answers by hand or in a test, but this question is asking for the bit logic.
