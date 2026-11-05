## Intuition

Let `reach(i)` be the least you must pay to be **standing** on step `i` (the top is `i = n`). You arrive on step `i` by leaving step `i − 1` or step `i − 2`, and leaving a step costs its fee. So

`reach(i) = min(reach(i − 1) + cost[i − 1], reach(i − 2) + cost[i − 2])`, with `reach(0) = reach(1) = 0` because both are free starting points.

For `cost = [2, 7, 4, 9, 1]`: `reach = [0, 0, 2, 6, 6, 7]`, so the top costs 7.

## Bottom-up with two variables

Every `reach(i)` depends only on lower steps, so the prices can be filled in from the bottom up, like a table `reach[0..n]` whose first two entries are 0. But the formula only ever reads the two entries just below `i`, so two variables are enough: `oneBelow` (`reach[i − 1]`) and `twoBelow` (`reach[i − 2]`), both starting at 0.

1. For each `step` from 2 to `n`, `current = min(oneBelow + cost[step − 1], twoBelow + cost[step − 2])`.
2. Slide up one step: `twoBelow = oneBelow`, then `oneBelow = current`.
3. When the loop finishes, `oneBelow` is the cost of the top.

For `cost = [2, 7, 4, 9, 1]`, `oneBelow` takes the values `2, 6, 6, 7`.

## Complexity

- **Time:** O(n). One comparison per step.
- **Space:** O(1). Two integers.

## Pitfalls

- **The top is past the last step.** The answer is `reach[n]`, not `reach[n − 1]`: you still have to leave the last step (or the one before it) and pay its fee.
- **Don't pay for the starting step on arrival.** In this formulation a fee is paid when you *leave* a step, so `reach(0)` and `reach(1)` are 0, not `cost[0]` and `cost[1]`.
- **Charge the step you leave, not the one you land on.** Arriving on step `i` with a 1-step costs `cost[i − 1]`. Writing `cost[i]` instead charges for the destination, and breaks at the top, which has no fee at all.
