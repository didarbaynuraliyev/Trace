## How it works

1. Walk index `i` from `0` to `nums.length - 1`.
2. Return `i` as soon as `nums[i] == target`.
3. Return `-1` if the loop finishes without a match.

## Complexity

- **Time:** O(n). Up to `10⁵` comparisons when `target` is near the end or absent.
- **Space:** O(1).

## Compared with the best approach

Reading the input array already costs O(n), so a linear scan passes the judge—but it violates the problem's O(log n) requirement and inspects up to `100,000` elements instead of at most `17`. One-pass binary search discards half the array on every probe by checking which half around `mid` is sorted.
