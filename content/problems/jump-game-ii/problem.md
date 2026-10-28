You start on index `0` of an integer array `nums`. From index `i` you may jump forward by any distance from `1` to `nums[i]`, landing on index `i + d`.

Return the **minimum number of jumps** needed to land on the last index. The input always allows reaching the last index.

### Constraints

- `1 ≤ nums.length ≤ 2·10⁵`
- `0 ≤ nums[i] ≤ 10⁵`
- The last index is reachable from index `0`.

### Follow-up

A DP over all earlier indices takes O(n²). Can you find the answer in one pass with O(1) extra space?
