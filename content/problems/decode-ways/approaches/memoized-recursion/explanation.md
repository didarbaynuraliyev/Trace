## How it works

1. Same recurrence: `count(i) = count(i + 1) + count(i + 2)`, where the second term only counts when `s[i..i+2)` is between 10 and 26, `count(i)` is 0 when `s[i]` is `'0'`, and `count(n) = 1`.
2. Keep a `memo` array of `n` ints filled with `-1`. A count of 0 is a real answer, so 0 can't mean "not computed yet".
3. Before working on `count(i)`, check `memo[i]`. If it's set, return it. Otherwise compute `ways`, store it in `memo[i]`, and return it.

## Complexity

- **Time:** O(n). Each `count(i)` is worked out once and every repeat is an O(1) lookup, so there are at most about 2n + 1 calls.
- **Space:** O(n) for the memo, plus O(n) for the recursion depth.

## Compared with the best approach

It's accepted with the same O(n) time, and it's the natural fix once you notice the repeated calls. The cost is memory: n memo slots and up to n + 1 nested calls. Each count only needs the two counts next to it, so a loop can fill them in one direction with no call stack and keep just two numbers, which is what the follow-up asks for.
