## Intuition

Look at the smallest value `numbers[l]` and the largest `numbers[r]`. If their sum is below the target, `numbers[l]` can't be in the answer: its biggest possible partner is already too small. If the sum is above the target, `numbers[r]` can't be in the answer: even its smallest possible partner is too big. Either way one end is ruled out, and the same reasoning applies to the window that remains.

## Brute force: O(n²)

Try every pair `i < j` and return the one that hits the target. With `n = 3·10⁵` that's up to 4.5·10¹⁰ checks. A hash map would bring it down to O(n) time, but it needs O(n) memory, which the problem forbids.

## Converging pointers: O(n)

Keep a window `[l, r]` that still contains the answer, starting with the whole array:

1. Compute `sum = numbers[l] + numbers[r]`.
2. If it equals `target`, return `[l + 1, r + 1]`.
3. If it is smaller, move `l` right. If it is larger, move `r` left.

In `[1, 3, 4, 6, 8, 11]` with target 10: 1 + 11 = 12 drops 11, 1 + 8 = 9 drops 1, 3 + 8 = 11 drops 8, 3 + 6 = 9 drops 3, and 4 + 6 = 10 is the answer `[3, 4]`.

Every step removes a value that provably belongs to no valid pair, so the answer is never skipped.

## Complexity

- **Time:** O(n). Each step moves one pointer inward, so there are at most `n - 1` steps.
- **Space:** O(1). Two indices and a sum.

## Pitfalls

- **The answer is 1-based.** Return `[l + 1, r + 1]`, not `[l, r]`.
- **Loop while `l < r`, not `l <= r`.** With `l == r` you would add a value to itself, which uses one position twice.
- **Watch the sum's range.** Values are at most 10⁹ in absolute value, so a sum is at most 2·10⁹ and still fits in an `int` (its limit is about 2.147·10⁹). Larger limits would need a `long`.
