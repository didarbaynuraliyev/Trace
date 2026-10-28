You stand on index `0` of an integer array `nums`. The value `nums[i]` is the **longest** jump you may make from index `i`: from there you can move forward by any distance from `1` to `nums[i]`. A value of `0` means you can't move from that index.

Return `true` if some sequence of jumps lands you on the **last index**, and `false` otherwise.

### Constraints

- `1 ≤ nums.length ≤ 2·10⁵`
- `0 ≤ nums[i] ≤ 10⁵`

### Follow-up

Marking every landing spot from every index can take O(n²) steps. Can you decide it in one pass with O(1) extra space?
