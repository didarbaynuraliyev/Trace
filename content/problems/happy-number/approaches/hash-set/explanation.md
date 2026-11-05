## How it works

1. Keep a `HashSet<Integer> seen` of the numbers the walk has visited.
2. While `n` is not 1 and not in `seen`, store `n` and replace it with `next(n)`, the sum of the squares of its digits.
3. The loop stops for one of two reasons. If `n == 1`, the number is happy. Otherwise `n` was seen before: each number has exactly one next number, so the walk is now going round a loop, and 1 is not in it.

For `15`: 15, 26, 40, 16, 37, 58, 89, 145, 42, 20, 4, and then **16** again. 16 is already in the set, so the answer is `false`, after storing 11 numbers.

## Complexity

- **Time:** O(log n). The first `next(n)` reads the digits of `n`; after that every value is at most 730, so the walk ends within 20 steps for any `int`.
- **Space:** O(log n), the bound usually quoted for this approach: one entry per step of the walk. In fact no `int` input makes the set hold more than 20 numbers, but each one is a boxed `Integer` in a hash table.

## Compared with the best approach

Both are O(log n) time, and this version even calls `next` less often (11 times for 15, where Floyd calls it 22 times), so it's a fine first answer. But it has to store every number on the path, while two pointers moving at different speeds detect the loop with no memory at all. That O(1) space is exactly what the follow-up asks for, and the same trick finds cycles in linked lists and in Find the Duplicate Number.
