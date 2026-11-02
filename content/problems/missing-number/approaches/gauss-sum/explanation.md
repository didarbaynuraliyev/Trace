## How it works

1. If nothing were missing, the array would hold `0, 1, …, n`, which add up to `n·(n + 1) / 2`.
2. Start from that total and subtract every value in `nums`.
3. Every present number cancels out, so what's left is the missing one.

## Complexity

- **Time:** O(n), one pass.
- **Space:** O(1), one `long`.

## Compared with the best approach

This ties with XOR: one pass, O(1) space, and both are fine interview answers. The only difference is overflow. `n·(n + 1)` reaches 9·10¹⁰ at `n = 3·10⁵`, far past the `int` limit of about 2.1·10⁹, and `n * (n + 1) / 2` in `int` divides an already wrapped product and returns garbage. So the total has to be a `long`. Plain `int` can also work if you subtract as you go (`missing += (i + 1) - nums[i]`): sums that wrap around still come back to the right value, because the final answer fits in an `int`. Either way, you have to make an argument about overflow. XOR works bit by bit with no carries, so it can't overflow and needs no such argument.
