## Intuition

Adding one column of two binary numbers gives a result digit and maybe a carry:

| a | b | digit | carry |
|---|---|---|---|
| 0 | 0 | 0 | 0 |
| 0 | 1 | 1 | 0 |
| 1 | 0 | 1 | 0 |
| 1 | 1 | 0 | 1 |

The digit column is exactly `a ^ b`, and the carry column is exactly `a & b`. A carry belongs one column further left, so all carries together are `(a & b) << 1`. That gives the identity

```
a + b = (a ^ b) + ((a & b) << 1)
```

The right-hand side is again an addition, but of the partial sum and the carries. Repeat until there are no carries left.

```
  a = 0111 (7), b = 0101 (5)
  round 1: a = 0010, b = 1010
  round 2: a = 1000, b = 0100
  round 3: a = 1100, b = 0000 → 12
```

## Brute force

Without `+` or `-` the only "naive" option is to simulate a ripple-carry adder: walk the 32 bit positions one by one, keep a carry bit, and set each result bit with `^` and `&`. It is correct and also O(32), just longer to write.

## XOR and carry

1. While `b != 0`:
   - `carry = (a & b) << 1` holds every column that overflows, moved left.
   - `a = a ^ b` adds every column without carrying.
   - `b = carry`, the carries that still have to be added.
2. Return `a`.

**Why it stops.** After a round, the lowest set bit of `b` is strictly higher than before, because the shift moves every carry at least one position left. After at most 32 rounds the carries are shifted out of bit 31 and disappear, and `b` is 0. Java's `int` drops that overflow bit silently, which is precisely what two's-complement addition does. So negative numbers need no special case: `-1 + 1` runs 32 rounds while the carry walks from bit 0 off the top, and returns 0.

## Complexity

- **Time:** O(1). At most 32 rounds for 32-bit integers.
- **Space:** O(1).

## Pitfalls

- **Compute the carry before overwriting `a`.** `a = a ^ b; carry = (a & b) << 1;` uses the new `a` and gives the wrong carry. Use a temporary.
- **In Python this loops forever on negatives,** because Python integers are unbounded and the carry never falls off. You would have to mask with `0xFFFFFFFF`. Java's fixed 32-bit `int` does that for you.
- **`<<` binds tighter than `&`.** Write `(a & b) << 1`. Without the parentheses, `a & b << 1` means `a & (b << 1)`.
