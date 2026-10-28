You are given an integer array `nums`. A **subsequence** keeps some of the elements, in their original order, and drops the rest. It doesn't have to be contiguous. It is **strictly increasing** when every kept element is larger than the one before it.

Return the length of the longest strictly increasing subsequence of `nums`.

### Constraints

- `1 ≤ nums.length ≤ 10⁵`
- `-10⁹ ≤ nums[i] ≤ 10⁹`

### Follow-up

Comparing every element with every earlier one gives an O(n²) solution. Can you get it down to O(n log n)?
