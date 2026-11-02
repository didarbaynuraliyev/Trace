## How it works

1. Put every value of `nums` into a hash set.
2. Ask the set about each candidate `0, 1, …, n` in turn.
3. The first candidate that isn't in the set is the missing number.

## Complexity

- **Time:** O(n). Both loops are linear, and each set operation is O(1) on average.
- **Space:** O(n) for the set.

## Compared with the best approach

It's linear and accepted, and it's the natural answer when the values aren't a neat range. Here they are, so storing all 3·10⁵ values as boxed `Integer`s is wasted memory: the follow-up asks for O(1) extra space. XOR folds the whole range and the whole array into one running `int`. A `boolean[n + 1]` would be lighter than a set, but it's still O(n) extra.
