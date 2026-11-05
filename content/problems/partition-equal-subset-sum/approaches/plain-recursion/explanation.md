## How it works

1. If the `total` is odd, return false. Otherwise look for a group that adds up to `target = total / 2`; the numbers left over then add up to `target` too.
2. `canReach(i, left)` asks whether some of `nums[i..]` add up to `left`. `left == 0` means the group is complete. Running out of numbers, or overshooting so that `left < 0`, means this branch fails.
3. Otherwise either take `nums[i]`, `canReach(i + 1, left - nums[i])`, or leave it out, `canReach(i + 1, left)`. The `||` stops as soon as the first branch works.

## Complexity

- **Time:** O(2ⁿ). Each number doubles the branches and nothing is remembered. When no group works, every take-or-leave choice gets tried: with 200 even numbers and an odd target, about 1.8·10⁶⁰ calls.
- **Space:** O(n) for the recursion, at most n + 1 calls deep.

## Compared with the best approach

It's the direct "try every subset" search, and when the answer is true it can get lucky early. But two different groups with the same sum lead to the same question `(i, left)`, and the search answers it again for each of them. There are only about `n · target` different questions, and the best approach doesn't even keep the index: one row of reachable sums is enough.
