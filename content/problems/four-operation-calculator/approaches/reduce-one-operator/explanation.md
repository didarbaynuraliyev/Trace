## How it works

1. Remove the spaces, giving `current`.
2. Find the operator to apply next with `firstOperator`: the first `*` or `/` from the left, or, if none is left, the first `+` or `-`. The scan starts at index 1, so a minus sign on a negative running total at index 0 is not taken for an operator.
3. `reduceAt` walks out from that operator to the ends of its two operands, computes the value, and builds a new string with the value in place of `left op right`.
4. Repeat until no operator is left, then parse `current`.

For `8+2*5-9/4`: `8+10-9/4`, then `8+10-2`, then `18-2`, then `16`.

## Complexity

- **Time:** O(n²). Every operator costs a scan and a full copy of the string. Once only `+` and `-` remain, each step also scans the whole string for a `*` or `/` that isn't there. A 2·10⁵-character sum of two-digit numbers has about 7·10⁴ operators, so that is roughly 10¹⁰ character reads and copies.
- **Space:** O(n) for the current string and its copy.

## Compared with the best approach

It follows the rules exactly as they are taught, one operator at a time, which makes it easy to check by hand. The cost is that each step forgets everything: the string is copied, and the next scan starts again from the left. The one-pass approach reads each character once and needs no copy at all.
