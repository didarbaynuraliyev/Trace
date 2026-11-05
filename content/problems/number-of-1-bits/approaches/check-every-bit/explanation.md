## How it works

1. `count = 0`.
2. Repeat 32 times: add the last bit, `n & 1`, to `count`, then shift with `n >>>= 1` so the next bit becomes the last one.
3. Return `count`.

## Complexity

- **Time:** O(32). Always exactly 32 passes, whatever `n` is.
- **Space:** O(1).

## Compared with the best approach

This is a tie in big-O: for a 32-bit `int` both loops are bounded by a constant. The difference is the number of passes. This one always makes 32, while `n & (n − 1)` makes one per 1-bit: 1 instead of 32 for 128, and still 30 instead of 32 for 2147483645, which has almost every bit set. It's still a good answer, the easiest one to explain, and the same loop answers "is bit i set?" questions.

Two details matter if you write it with a `while (n != 0)` loop instead of a fixed 32 passes. Use `>>>`, not `>>`: an arithmetic shift copies the sign bit in from the left, so a negative `n` never reaches 0 and the loop never ends. And if you compare instead of adding, write `(n & 1) == 1`, because `==` binds tighter than `&`.
