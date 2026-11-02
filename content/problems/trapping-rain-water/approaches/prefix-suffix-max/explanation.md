## How it works

1. Sweep left to right filling `leftMax[i] = Math.max(leftMax[i - 1], height[i])`.
2. Sweep right to left filling `rightMax[i] = Math.max(rightMax[i + 1], height[i])`.
3. Sweep once more adding `Math.min(leftMax[i], rightMax[i]) - height[i]` to `water`.

## Complexity

- **Time:** O(n). Three linear passes over `n` bars.
- **Space:** O(n). Two `int[n]` tables (`4·10⁵` ints at `n = 2·10⁵`).

## Compared with the best approach

Precomputing both arrays removes the inner scans cleanly and is almost impossible to get wrong under interview pressure. However, bar `i` only ever uses `min(leftMax[i], rightMax[i])`, not both values separately—converging two pointers settle whichever side currently has the lower wall in a single pass with O(1) extra memory. Prefix/suffix arrays remain valuable when you need O(1) random-access queries for the water above arbitrary individual bars.
