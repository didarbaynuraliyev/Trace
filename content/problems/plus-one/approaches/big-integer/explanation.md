## How it works

1. Append every digit to a `StringBuilder text`, so `[2, 0, 2, 6]` becomes `"2026"`.
2. Parse it with `new java.math.BigInteger(...)`, add `BigInteger.ONE`, and turn the sum back into a string `sum`.
3. Allocate `result` with `sum.length()` slots and fill it with `sum.charAt(i) - '0'`.

The number has to be a `BigInteger`: a `long` holds at most 19 digits (up to about 9.2·10¹⁸), so building `value = value * 10 + digit` overflows past 18 digits, and the input can have 100. The judge only imports `java.util`, so the class is written with its full name.

## Complexity

- **Time:** O(n²). Parsing multiplies the whole number built so far by 10⁹ for every 9 digits, and `toString()` divides it back down a chunk at a time. At n = 100 that is only about a hundred word operations, so it's fast here.
- **Space:** O(n): the builder, two strings, two `BigInteger`s and the result array.

## Compared with the best approach

It's the most direct idea and it's correct for any length, but it converts all n digits into a number and back even though adding 1 usually changes only the last digit. Carrying from the right touches just the trailing 9s plus one digit and changes the array in place. Converting is a fine shortcut in a quick script; in an interview it skips the point of the exercise, and Multiply Strings forbids `BigInteger` outright.
