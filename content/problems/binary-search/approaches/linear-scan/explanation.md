## How it works

1. Walk index `i` from `0` to `nums.length - 1`.
2. Return `i` as soon as `nums[i] == target`.
3. If the loop finishes without a match, return `-1`.

## Complexity

- **Time:** O(n). Up to `10⁵` comparisons when `target` sits near the end or is missing.
- **Space:** O(1). Only the loop index `i`.

## Compared with the best approach

Parsing the input array for a single test case already takes O(n) time, so a linear scan passes the judge—but it breaks the problem's O(log n) requirement and inspects up to `100,000` elements where binary search needs at most `17`. Linear scan is only preferable on unsorted arrays or tiny slices of a few elements where branch-free sequential reads are all you need.
