## Intuition

A value is a duplicate exactly when it was already seen earlier in the array. So if we remember every value we pass, each new number needs only one question: *"is this in my memory?"*. A hash set answers that in O(1) on average.

## Brute force: O(n²)

Compare every pair `i < j` and return `true` on the first match. With `n = 3·10⁵` that is about 4.5·10¹⁰ comparisons, far too slow. Sorting first and comparing neighbours brings it down to O(n log n), but it reorders the input and is still slower than necessary.

## One pass with a hash set: O(n)

Keep a set `seen` of the values passed so far:

1. For each `num`, check whether `seen` contains it.
2. If it does, `num` appeared before: return `true`.
3. Otherwise add `num` to `seen` and move on.

If the loop finishes without a hit, all values are distinct, so return `false`. For `[3, 8, 1, 6, 9, 8, 5]` the set grows to `{3, 8, 1, 6, 9}`, and the second 8 is caught on its lookup.

## Complexity

- **Time:** O(n). Each lookup and insert is O(1) on average, and the scan can stop early.
- **Space:** O(n) for the set in the worst case (no duplicates).

## Pitfalls

- **Check before you add.** Adding `num` first and then asking whether the set contains it is always `true`. Alternatively, use the boolean returned by `seen.add(num)`, which is `false` when the value was already there.
- **Don't index an array by value.** Values reach ±10⁹ and can be negative, so a boolean lookup table doesn't fit.
- **Return as soon as you find a repeat.** There is no need to scan the rest of the array.
