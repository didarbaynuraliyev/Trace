## How it works

1. Same recursion: `best(i, tookFirst) = max(best(i + 1, tookFirst), nums[i] + best(i + 2, tookFirst || i == 0))`, with 0 past the end and 0 for the last house when `tookFirst` is true.
2. Keep a `memo` with two rows, one per value of `tookFirst`, and one column per house, filled with `-1`. A haul of 0 is possible, so 0 can't mean "not solved yet".
3. Before working out `best(i, tookFirst)`, check `memo[row][i]`. If it's known, return it. Otherwise compute it, store it, and return it.

## Complexity

- **Time:** O(n). There are about 2n states and each is solved once; every repeat is an O(1) lookup, about 4n calls in total.
- **Space:** O(n) for the 2 × n memo, plus O(n) for the recursion depth.

## Compared with the best approach

It's accepted with the same O(n) time, and it's the natural fix once you spot the repeated calls. The memo also shows the key insight: `tookFirst` is decided at house 0 and never changes afterwards, so apart from that first choice the two rows never read each other. They are really two independent straight streets. The best approach solves those two streets directly with a loop, so it needs no flag, no table and no call stack.
