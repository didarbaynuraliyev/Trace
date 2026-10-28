## Intuition

Adding 1 only ever changes a **suffix** of the number: the trailing 9s turn into 0s and the digit just before them goes up by one. Everything further left stays the same. If every digit is 9, the number grows by one digit: `99…9 + 1 = 100…0`.

## Brute force: convert to a number

Build the value as `value = value * 10 + digit`, add 1, and split it back into digits. It is O(n), but a `long` only holds about 18 digits and the input can have 100, so the result overflows. Using `BigInteger` would work but misses the point of the exercise.

## Carry from the right

Walk from the last index to the first:

- If `digits[i] < 9`, increment it and return the array. The carry is absorbed, so no other digit changes.
- Otherwise `digits[i]` is 9; it becomes 0 and the carry moves on to `i - 1`.

For `[3, 9, 9]`: index 2 is 9 → 0, index 1 is 9 → 0, index 0 is 3 → 4. Return `[4, 0, 0]`.

If the loop runs off the front, every digit was 9 and is now 0. Allocate an array of length `n + 1`; Java fills it with zeros, so only `result[0] = 1` is needed.

## Complexity

- **Time:** O(n) in the worst case (all nines). Most inputs stop at the very last digit.
- **Space:** O(1) extra, except for the new `n + 1` array in the all-nines case.

## Pitfalls

- **Overflow:** don't convert to `int` or `long`; 100 digits don't fit.
- **Return early.** Once a digit below 9 is incremented, the job is done. Continuing would add the carry again.
- **All nines:** the answer is one digit longer. Forgetting this case returns `[0, 0]` for `[9, 9]`.
- **Most significant digit first:** the carry moves toward index 0, so loop from the end.
