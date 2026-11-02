## How it works

1. Call `Arrays.sort(nums)` so any repeated value sits in adjacent slots.
2. Scan `i` from `1` to `nums.length - 1` and return `nums[i]` as soon as `nums[i] == nums[i - 1]`.

## Complexity

- **Time:** O(n log n). Dual-pivot quicksort dominates the O(n) adjacent scan (`≈ 5.5·10⁶` operations at `n = 3·10⁵`).
- **Space:** O(log n) stack space inside `Arrays.sort(int[])` (no heap allocation), **at the cost of mutating `nums`**.

## Compared with the best approach

If modifying the input array were allowed, sorting would be a two-liner with small memory overhead. Here the problem explicitly forbids changing `nums`—and copying `nums` first to preserve it would break the O(1) space rule instead. Floyd's tortoise-and-hare walk respects both rules and drops the extra `log n` factor.
