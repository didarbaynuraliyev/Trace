## Intuition

You know exactly which numbers *should* be present: all of `0 … n`. Put the expected numbers and the actual values into one bag and remove matching pairs. Everything that is present appears twice and vanishes, and only the absent number is left.

XOR does that pairing for free. `x ^ x = 0`, `x ^ 0 = x`, and the order doesn't matter. The indices `0 … n−1` plus the extra `n` supply the expected numbers, and `nums[i]` supplies the actual ones:

```
nums = [4, 2, 0, 1], n = 4
missing = 4 ^ (0^4) ^ (1^2) ^ (2^0) ^ (3^1)
        = (4^4) ^ (0^0) ^ (1^1) ^ (2^2) ^ 3 = 3
```

## Brute force

For each candidate `c` from `0` to `n`, scan the array for it and return the first one not found. That is **O(n²)**: about 4.5·10¹⁰ steps for `n = 3·10⁵`.

Sorting and looking for the first `i` with `nums[i] != i` is **O(n log n)**. A boolean array of size `n + 1` is **O(n)** time but **O(n)** extra memory.

## XOR indices against values

1. `missing = n`.
2. For each `i`: `missing ^= i ^ nums[i]`.
3. Return `missing`.

**Alternative, Gauss sum.** `0 + 1 + … + n = n(n+1)/2`, so the answer is that total minus the sum of `nums`. Compute it in `long`, or keep a running `int` difference `total += (i + 1) − nums[i]`, which never leaves the `int` range.

## Complexity

- **Time:** O(n), one pass.
- **Space:** O(1).

## Pitfalls

- **Don't forget `n` itself.** The indices only reach `n − 1`. Starting from `missing = 0` leaves `n` without a twin, so the answer comes out wrong: for `[2, 0, 1]` you would get 0 instead of 3.
- **`n * (n + 1) / 2` overflows `int`** once `n` passes about 46 000: the product wraps before the division. XOR has no overflow at all.
- **The answer can be 0.** In `[1, 2]` everything cancels down to 0, so don't use 0 as a "not found" marker.
