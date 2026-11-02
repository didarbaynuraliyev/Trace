## How it works

At each bar `i`, run one loop from `0` to `i` to find `leftMax` and a second loop from `i` to `n - 1` to find `rightMax`. The water above bar `i` is `Math.min(leftMax, rightMax) - height[i]` (which is `0` when bar `i` itself is the tallest on either side).

## Complexity

- **Time:** O(n²). Every bar scans the entire array (`(i + 1) + (n − i) = n + 1` reads per bar), totaling `n·(n + 1)` reads—about `4·10¹⁰` at `n = 2·10⁵`.
- **Space:** O(1). Only `water`, `leftMax`, `rightMax` and loop counters.

## Compared with the best approach

Brute force translates the formula `min(leftMax, rightMax) - height[i]` literally into code, making it a clear mental model to start from. Its flaw is forgetting everything between adjacent bars: `leftMax` at `i` is just `max(leftMax at i − 1, height[i])`, and two pointers compute whichever maximum is smaller on the fly in one O(n) pass with O(1) space.
