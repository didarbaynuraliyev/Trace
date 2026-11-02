## How it works

1. If the lengths differ, return `false`.
2. Walk `s` and add 1 to the map entry of every letter.
3. Walk `t` and take 1 away for each letter. A letter that is missing or already at 0 means `t` needs more of it than `s` has: return `false`.
4. Otherwise return `true`. Equal lengths and no count below 0 mean every count ended at exactly 0.

It's the same algorithm as the best approach, only with a map instead of a fixed array.

## Complexity

- **Time:** O(n). Each map update is O(1) on average.
- **Space:** O(k) for `k` distinct characters. Here `k` is at most 26.

## Compared with the best approach

It's the right choice for the Unicode follow-up, where an array with one slot per possible character would be huge. (For characters outside the Basic Multilingual Plane, count code points with `s.codePoints()` instead of `char`s.) For lowercase letters, though, it's slower in practice: every update hashes the key and boxes the count into an `Integer`, while the `int[26]` just bumps an array slot.
