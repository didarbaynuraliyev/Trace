## How it works

1. Instead of building a merged array, advance two indices `i` (in `nums1`) and `j` (in `nums2`) exactly `total / 2 + 1` times—each step picking the smaller next element.
2. Track only the last two picked values `prev` and `curr`.
3. Once `step == total / 2`, `curr` is the middle value when `total` is odd, and `(prev + curr) / 2.0` is the median when `total` is even.

## Complexity

- **Time:** O(m + n). Performs `(m + n) / 2 + 1` steps (`≤ 1,001` at `m + n ≤ 2,000`).
- **Space:** O(1). Only `i`, `j`, `prev`, and `curr`.

## Compared with the best approach

Dropping the `merged` array and stopping halfway fixes both wastes of full merging, reaching O(1) space. Because reading the input already costs O(m + n), the judge accepts it easily—yet on two sorted arrays already in memory, walking `(m + n) / 2` steps is linear (`1,001` steps at `m = n = 1,000`, or `10⁶` at `10⁶`) whereas binary searching the cut of the shorter array finishes in `O(log min(m, n))` (`≤ 10` probes at `1,000`). Two pointers is the right choice when inputs arrive as **forward-only sorted streams** without random access.
