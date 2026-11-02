## How it works

1. If the array is empty, return 0.
2. Sort `nums`. Now every run of consecutive values sits side by side.
3. Scan from left to right with a running `length`:
   - If `nums[i]` equals the value before it, it's a duplicate. Skip it.
   - If it's exactly one more, the run grows: `length++`.
   - Otherwise a new run starts: `length = 1`.
4. Keep the largest `length` in `longest` and return it.

## Complexity

- **Time:** O(n log n) for the sort, plus O(n) for the scan.
- **Space:** O(1) extra, because it sorts `nums` in place (Java's sort still uses an O(log n) recursion stack). Sorting a copy instead would cost O(n).

## Compared with the best approach

It's accepted, simple, and needs no hash set. But the sort costs an extra log n factor, about 18 at `n = 2·10⁵`, and the problem asks for O(n). It also reorders the caller's array, a side effect worth mentioning in an interview. It's still a fine choice when memory is tight and changing the input is allowed.
