You are given an integer array `nums` and an integer `target`. Put either a `+` or a `−` sign in front of **every** element of `nums`, keeping their order, and evaluate the resulting expression. For example, `nums = [3, 1]` can become `+3 + 1 = 4`, `+3 − 1 = 2`, `−3 + 1 = −2` or `−3 − 1 = −4`.

Return how many of the `2ⁿ` sign assignments evaluate to exactly `target`. Assignments are counted by position: when `nums` contains a `0`, `+0` and `−0` count as two different assignments.

### Constraints

- `1 ≤ nums.length ≤ 40`
- `0 ≤ nums[i] ≤ 1000`
- `0 ≤ sum(nums) ≤ 1000`
- `-1000 ≤ target ≤ 1000`
- The answer fits in a 32-bit signed integer.
