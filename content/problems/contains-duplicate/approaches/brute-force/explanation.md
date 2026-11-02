## How it works

Fix the first index `i`, then compare `nums[i]` with every later value `nums[j]`. The first equal pair is a repeat, so return `true`. If no pair matches, return `false`. The inner loop starts at `i + 1`, so a value is never compared with itself and no pair is checked twice.

## Complexity

- **Time:** O(n²). With no repeat it checks all n·(n − 1)/2 pairs, about 4.5·10¹⁰ at `n = 3·10⁵`.
- **Space:** O(1). Only the two indices.

## Compared with the best approach

It's obviously correct and needs no extra memory, so it's a fine first idea to say out loud. But every value re-scans everything after it. The hash set remembers what it has passed, so each value costs one lookup instead of a whole scan. Brute force is only reasonable for a handful of values.
