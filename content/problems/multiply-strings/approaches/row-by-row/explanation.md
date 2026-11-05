## How it works

1. Return `"0"` right away if either number is `"0"`.
2. For each digit `b` of `num2`, from the last to the first, build a row: `timesDigit(num1, b)` multiplies `num1` by the single digit `b` with a carry, and `"0".repeat(n - 1 - j)` shifts it to `b`'s place.
3. Add the row into `total` with string addition (`add`), which builds a new string each time.

This is long multiplication exactly as written on paper, rows and all. (Adding every single digit product as its own shifted string would be worse still: m·n additions of up to m + n digits each, about 1.6·10¹⁰ steps at 2000 × 2000 digits.)

## Complexity

- **Time:** O(n · (m + n)). Each of the n rows costs O(m) to build, and adding it walks the whole running total, padding zeros included, about m + n digits. At 2000 × 2000 digits that is about 1.2·10⁷ digit steps, against the digit array's 4·10⁶ products.
- **Space:** O(m + n) at a time, but every row and every partial sum is a new string.

## Compared with the best approach

When the numbers have similar lengths, both are quadratic and this one is accepted; it does about three times the work and creates new strings for every row. The waste is in the adding: each row is added in full, padding zeros included. The digit array skips that by adding each product a·b straight into its two slots. The gap is clearest when `num2` is much longer than `num1`: `"7"` times a 2000-digit number takes about 4·10⁶ digit steps here, against 2000 products. Writing the rows out is still the version that's easiest to check by hand.
