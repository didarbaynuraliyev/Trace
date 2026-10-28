A staircase has `cost.length` steps, numbered from `0`. Leaving step `i` costs `cost[i]`, and each time you leave a step you go up either **one** or **two** steps.

You may start on step `0` or on step `1` without paying anything. The top is the position just past the last step, `cost.length`. Return the smallest total amount you have to pay to get there.

### Constraints

- `2 ≤ cost.length ≤ 1000`
- `0 ≤ cost[i] ≤ 999`

### Follow-up

Trying every route takes exponential time. Can you do it in one pass with O(1) extra memory?
