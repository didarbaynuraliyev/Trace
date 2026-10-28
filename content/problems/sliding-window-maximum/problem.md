You are given an integer array `nums` and a window size `k`. A window covering `k` consecutive elements starts at the left end of the array and moves one position to the right at a time until its right edge reaches the last element.

Return an array with the **largest value inside each window**, in the order the windows appear. The result has `nums.length - k + 1` elements.

### Constraints

- `1 ≤ nums.length ≤ 3·10⁵`
- `-10⁹ ≤ nums[i] ≤ 10⁹`
- `1 ≤ k ≤ nums.length`

### Follow-up

Scanning each window costs O(n · k), and a heap gives O(n log n). Can you do it in O(n)?
