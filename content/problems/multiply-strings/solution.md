## Intuition

In long multiplication every step multiplies one digit by one digit. If digits are indexed from the left, `num1[i]` stands for `num1[i] · 10^(m−1−i)` and `num2[j]` for `num2[j] · 10^(n−1−j)`. Their product is worth `a·b · 10^(m+n−2−i−j)`, which in an array of `m + n` digits (index 0 most significant) means: the ones digit of `a·b` goes to slot `i + j + 1`, its tens digit to slot `i + j`.

So the shifted rows of the paper method don't have to be written out. Every digit product can be added straight into its two slots.

## Brute force

- **Repeated addition** of `num1`, `num2` times, is hopeless: `num2` can have 2000 digits.
- **Adding shifted pieces one at a time:** for every digit pair, build the string `a·b` followed by the right number of zeros and add it to a running total with string addition. Each addition costs O(m + n), so the whole thing is O(m·n·(m + n)), roughly 1.6·10¹⁰ steps for two 2000-digit numbers.

## Grade-school multiplication into one array

```
product = new int[m + n]
for i = m−1 … 0:
    for j = n−1 … 0:
        total = product[i + j + 1] + a · b
        product[i + j + 1] = total % 10
        product[i + j] += total / 10
```

Working from the right means slot `i + j + 1` already holds everything added to it so far, so `total % 10` is its digit for now, and the carry moves one slot left. That slot is normalized again by a later step, except slot 0, which ends up as a single digit because the product has at most `m + n` digits.

For `47 × 86`: `7 × 6 = 42` → slot 3 = 2, slot 2 += 4. `7 × 8 = 56`, plus 4 = 60 → slot 2 = 0, slot 1 += 6. `4 × 6 = 24`, plus 0 = 24 → slot 2 = 4, slot 1 += 2 (now 8). `4 × 8 = 32`, plus 8 = 40 → slot 1 = 0, slot 0 += 4. The array is `4 0 4 2`.

Finally, skip leading zeros and join the rest. If nothing is left, the answer is `"0"`.

## Complexity

- **Time:** O(m·n): one constant-time step per digit pair.
- **Space:** O(m + n) for the digit array and the output.

## Pitfalls

- **Leading zeros:** `"0" × "9134"` must give `"0"`, and `"25" × "4"` must give `"100"`, not `"0100"`.
- **Indices:** the ones digit goes to `i + j + 1`, the carry to `i + j`. Mixing them up shifts the whole answer by one place.
- **Characters to digits:** `num1.charAt(i) - '0'`, not `(int) num1.charAt(i)`.
- **Don't parse the inputs** with `Long.parseLong`: anything past 19 digits overflows.
