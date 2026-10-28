You are given an integer array `nums` and an integer `k`. Return the `k`-th largest value in the array, that is, the value that would sit at position `k` (counting from 1) if the array were sorted from largest to smallest.

Equal values count separately: in `[4, 4, 1]` both the 1st and the 2nd largest are `4`.

### Constraints

- `1 ≤ k ≤ nums.length ≤ 10⁵`
- `-10⁴ ≤ nums[i] ≤ 10⁴`

### Follow-up

Can you beat sorting the whole array? Try a heap that never holds more than `k` values, or partition the array around a pivot the way quicksort does.
