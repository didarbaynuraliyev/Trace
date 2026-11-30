You are given an integer array `nums` and an integer `k`. Count the **subarrays** of `nums` whose elements add up to exactly `k`.

A subarray is a non-empty block of consecutive elements. Two subarrays are different when they start or end at different positions, even if they hold the same values. The numbers in `nums` can be negative or zero.

### Constraints

- `1 ≤ nums.length ≤ 2·10⁵`
- `-1000 ≤ nums[i] ≤ 1000`
- `-10⁹ ≤ k ≤ 10⁹`
- The answer fits in a 32-bit signed integer.

### Follow-up

Trying every start and end position takes O(n²). Can you count the subarrays in a single pass?
